import React, { useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { createRoomFile, deleteRoomFile, uploadRoomFolder } from '../services/api';
import { FileIcon, FolderIcon, PlusIcon, UploadIcon } from './Icons';

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  '__pycache__',
  'venv',
  '.venv',
  'dist',
  'build',
  '.next',
  '.idea',
  '.vscode',
]);

const BINARY_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.bmp', '.svg',
  '.pdf', '.zip', '.tar', '.gz', '.rar', '.7z',
  '.exe', '.dll', '.so', '.dylib', '.bin', '.class', '.jar',
  '.pyc', '.pyo', '.woff', '.woff2', '.ttf', '.eot',
  '.mp3', '.mp4', '.wav', '.avi', '.mov', '.db', '.sqlite',
]);

const MAX_FILE_BYTES = 512 * 1024;
const MAX_UPLOAD_FILES = 200;

const FILE_BADGE_COLORS = {
  py: { label: 'PY', color: '#38bdf8' },
  js: { label: 'JS', color: '#facc15' },
  jsx: { label: 'JSX', color: '#facc15' },
  ts: { label: 'TS', color: '#60a5fa' },
  tsx: { label: 'TSX', color: '#60a5fa' },
  java: { label: 'JAVA', color: '#fb923c' },
  cpp: { label: 'C++', color: '#f472b6' },
  c: { label: 'C', color: '#f472b6' },
  go: { label: 'GO', color: '#22d3ee' },
  rs: { label: 'RS', color: '#f97316' },
  html: { label: 'HTML', color: '#fb7185' },
  css: { label: 'CSS', color: '#c084fc' },
  sql: { label: 'SQL', color: '#34d399' },
  json: { label: 'JSON', color: '#2dd4bf' },
  md: { label: 'MD', color: '#a78bfa' },
};

function getFileBadge(filename) {
  const idx = filename.lastIndexOf('.');
  const ext = idx !== -1 ? filename.slice(idx + 1).toLowerCase() : '';
  return FILE_BADGE_COLORS[ext] || { label: 'TXT', color: '#94a3b8' };
}

function isIgnoredOrBinary(relPath, size) {
  const parts = relPath.replace(/\\/g, '/').split('/');
  if (parts.some((p) => IGNORED_DIRS.has(p))) return true;
  if (size > MAX_FILE_BYTES) return true;
  const dotIdx = relPath.lastIndexOf('.');
  if (dotIdx !== -1) {
    const ext = relPath.slice(dotIdx).toLowerCase();
    if (BINARY_EXTENSIONS.has(ext)) return true;
  }
  return false;
}

const styles = {
  section: {
    padding: '12px 14px',
    borderBottom: '1px solid var(--border)',
  },
  headerRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: 'var(--text-muted)',
    fontWeight: 600,
  },
  btnRow: {
    display: 'flex',
    gap: 5,
    marginBottom: 8,
  },
  actionBtn: {
    flex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: '5px 6px',
    borderRadius: 5,
    border: '1px solid var(--border)',
    background: 'var(--bg-canvas)',
    color: 'var(--text-secondary)',
    fontSize: 11.5,
    fontWeight: 500,
    cursor: 'pointer',
  },
  newFileForm: {
    display: 'flex',
    gap: 4,
    marginBottom: 8,
  },
  input: {
    flex: 1,
    minWidth: 0,
    padding: '5px 8px',
    background: 'var(--bg-canvas)',
    border: '1px solid var(--border)',
    borderRadius: 5,
    color: 'var(--text-primary)',
    fontSize: 12,
    outline: 'none',
  },
  addBtn: {
    padding: '5px 9px',
    borderRadius: 5,
    border: 'none',
    background: 'var(--accent)',
    color: '#fff',
    fontSize: 11.5,
    fontWeight: 600,
    cursor: 'pointer',
  },
  list: {
    maxHeight: 220,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: '5px 7px',
    borderRadius: 5,
    fontSize: 12.5,
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    fontFamily: 'var(--font-mono)',
  },
  itemActive: {
    background: 'linear-gradient(90deg, rgba(124, 58, 237, 0.22) 0%, rgba(34, 211, 238, 0.1) 100%)',
    borderLeft: '2px solid #a855f7',
    color: '#e0e7ff',
    fontWeight: 600,
  },
  extTag: {
    fontSize: 9.5,
    fontWeight: 700,
    fontFamily: 'var(--font-mono)',
    minWidth: 26,
    textAlign: 'center',
    flexShrink: 0,
  },
  folderHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    padding: '4px 6px',
    fontSize: 12,
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    userSelect: 'none',
    fontFamily: 'var(--font-mono)',
  },
  deleteBtn: {
    marginLeft: 'auto',
    border: 'none',
    background: 'transparent',
    color: 'var(--text-muted)',
    fontSize: 14,
    cursor: 'pointer',
    padding: '0 4px',
    lineHeight: 1,
  },
};

export default function FileExplorer({
  roomId,
  roomLanguage,
  files,
  activeFile,
  isOwnerOrEditor,
  onSelectFile,
  onFilesChanged,
}) {
  const [showNewInput, setShowNewInput] = useState(false);
  const [newFilename, setNewFilename] = useState('');
  const [uploading, setUploading] = useState(false);
  const [collapsedDirs, setCollapsedDirs] = useState({});

  const folderInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const grouped = useMemo(() => {
    const rootFiles = [];
    const dirs = {};

    for (const f of files) {
      const idx = f.filename.lastIndexOf('/');
      if (idx === -1) {
        rootFiles.push(f);
      } else {
        const dir = f.filename.slice(0, idx);
        const base = f.filename.slice(idx + 1);
        if (!dirs[dir]) dirs[dir] = [];
        dirs[dir].push({ ...f, displayName: base });
      }
    }
    const sortedDirs = Object.keys(dirs).sort();
    return { rootFiles, dirs, sortedDirs };
  }, [files]);

  const handleCreateFile = async (e) => {
    e.preventDefault();
    const trimmed = newFilename.trim();
    if (!trimmed) return;
    try {
      const res = await createRoomFile(roomId, { filename: trimmed, content: '' });
      setNewFilename('');
      setShowNewInput(false);
      await onFilesChanged();
      onSelectFile(res.data);
      toast.success(`Created ${res.data.filename}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create file');
    }
  };

  const handleUploadSelection = async (fileList) => {
    if (!fileList || fileList.length === 0) return;

    setUploading(true);
    try {
      const toUpload = [];
      let skipped = 0;

      for (const file of Array.from(fileList)) {
        const relPath = file.webkitRelativePath || file.name;
        if (isIgnoredOrBinary(relPath, file.size)) {
          skipped++;
          continue;
        }
        if (toUpload.length >= MAX_UPLOAD_FILES) {
          skipped++;
          continue;
        }
        const text = await file.text();
        if (text.includes('\u0000')) {
          skipped++;
          continue;
        }
        toUpload.push({ filename: relPath, content: text });
      }

      if (toUpload.length === 0) {
        toast.error('No supported text/code files found to upload');
        return;
      }

      const res = await uploadRoomFolder(roomId, toUpload);
      await onFilesChanged();
      if (res.data && res.data.length > 0) {
        onSelectFile(res.data[0]);
      }
      const skipMsg = skipped > 0 ? ` (${skipped} skipped)` : '';
      toast.success(`Uploaded ${toUpload.length} file${toUpload.length === 1 ? '' : 's'}${skipMsg}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to upload files');
    } finally {
      setUploading(false);
      if (folderInputRef.current) folderInputRef.current.value = '';
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (e, file) => {
    e.stopPropagation();
    if (!window.confirm(`Delete ${file.filename}?`)) return;
    try {
      await deleteRoomFile(roomId, file.id);
      if (activeFile?.id === file.id) {
        onSelectFile(null);
      }
      await onFilesChanged();
      toast.success(`Deleted ${file.filename}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete file');
    }
  };

  const toggleDir = (dir) => {
    setCollapsedDirs((prev) => ({ ...prev, [dir]: !prev[dir] }));
  };

  return (
    <div style={styles.section}>
      <div style={styles.headerRow}>
        <div style={styles.label}>Files ({files.length})</div>
      </div>

      {isOwnerOrEditor && (
        <>
          <div style={styles.btnRow}>
            <button
              type="button"
              style={styles.actionBtn}
              onClick={() => setShowNewInput((v) => !v)}
              title="Create a new file"
            >
              <PlusIcon size={11} />
              File
            </button>
            <button
              type="button"
              style={styles.actionBtn}
              onClick={() => folderInputRef.current?.click()}
              disabled={uploading}
              title="Upload an entire folder"
            >
              <FolderIcon size={11} />
              {uploading ? '...' : 'Folder'}
            </button>
            <button
              type="button"
              style={styles.actionBtn}
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              title="Upload files"
            >
              <UploadIcon size={11} />
              Upload
            </button>
          </div>

          <input
            ref={folderInputRef}
            type="file"
            webkitdirectory=""
            directory=""
            multiple
            style={{ display: 'none' }}
            onChange={(e) => handleUploadSelection(e.target.files)}
          />
          <input
            ref={fileInputRef}
            type="file"
            multiple
            style={{ display: 'none' }}
            onChange={(e) => handleUploadSelection(e.target.files)}
          />

          {showNewInput && (
            <form style={styles.newFileForm} onSubmit={handleCreateFile}>
              <input
                style={styles.input}
                placeholder="e.g. main.py or src/app.js"
                value={newFilename}
                onChange={(e) => setNewFilename(e.target.value)}
                autoFocus
              />
              <button type="submit" style={styles.addBtn}>Add</button>
            </form>
          )}
        </>
      )}

      <div style={styles.list}>
        <div
          style={{ ...styles.item, ...(activeFile === null ? styles.itemActive : {}) }}
          onClick={() => onSelectFile(null)}
          title="Default room scratchpad"
        >
          <FileIcon size={12} />
          <span>Main ({roomLanguage})</span>
        </div>

        {grouped.rootFiles.map((file) => {
          const badge = getFileBadge(file.filename);
          return (
            <div
              key={file.id}
              style={{ ...styles.item, ...(activeFile?.id === file.id ? styles.itemActive : {}) }}
              onClick={() => onSelectFile(file)}
              title={file.filename}
            >
              <span style={{ ...styles.extTag, color: badge.color }}>{badge.label}</span>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {file.filename}
              </span>
              {isOwnerOrEditor && (
                <button
                  type="button"
                  style={styles.deleteBtn}
                  onClick={(e) => handleDelete(e, file)}
                  title="Delete file"
                >
                  &times;
                </button>
              )}
            </div>
          );
        })}

        {grouped.sortedDirs.map((dir) => {
          const isCollapsed = !!collapsedDirs[dir];
          return (
            <div key={dir}>
              <div style={styles.folderHeader} onClick={() => toggleDir(dir)}>
                <span style={{ fontSize: 10 }}>{isCollapsed ? '▸' : '▾'}</span>
                <FolderIcon size={12} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {dir}/
                </span>
              </div>
              {!isCollapsed &&
                grouped.dirs[dir].map((file) => {
                  const badge = getFileBadge(file.filename);
                  return (
                    <div
                      key={file.id}
                      style={{
                        ...styles.item,
                        paddingLeft: 18,
                        ...(activeFile?.id === file.id ? styles.itemActive : {}),
                      }}
                      onClick={() => onSelectFile(file)}
                      title={file.filename}
                    >
                      <span style={{ ...styles.extTag, color: badge.color }}>{badge.label}</span>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {file.displayName}
                      </span>
                      {isOwnerOrEditor && (
                        <button
                          type="button"
                          style={styles.deleteBtn}
                          onClick={(e) => handleDelete(e, file)}
                          title="Delete file"
                        >
                          &times;
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
