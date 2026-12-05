import React, { useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { createRoomFile, deleteRoomFile, uploadRoomFolder } from '../services/api';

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
    padding: '10px 16px',
    borderBottom: '1px solid #21262d',
  },
  headerRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: '0.7rem',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    color: '#484f58',
    fontWeight: 600,
  },
  btnRow: {
    display: 'flex',
    gap: 4,
    marginBottom: 8,
  },
  actionBtn: {
    flex: 1,
    padding: '4px 6px',
    borderRadius: 4,
    border: '1px solid #30363d',
    background: '#0d1117',
    color: '#c9d1d9',
    fontSize: '0.72rem',
    fontWeight: 600,
    cursor: 'pointer',
    textAlign: 'center',
  },
  newFileForm: {
    display: 'flex',
    gap: 4,
    marginBottom: 8,
  },
  input: {
    flex: 1,
    minWidth: 0,
    padding: '4px 8px',
    background: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: 4,
    color: '#c9d1d9',
    fontSize: '0.78rem',
    outline: 'none',
  },
  addBtn: {
    padding: '4px 8px',
    borderRadius: 4,
    border: 'none',
    background: '#238636',
    color: '#fff',
    fontSize: '0.72rem',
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
    padding: '4px 6px',
    borderRadius: 4,
    fontSize: '0.78rem',
    color: '#c9d1d9',
    cursor: 'pointer',
  },
  itemActive: {
    background: '#1f6feb33',
    color: '#58a6ff',
    fontWeight: 600,
  },
  folderHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    padding: '3px 4px',
    fontSize: '0.74rem',
    color: '#8b949e',
    cursor: 'pointer',
    userSelect: 'none',
  },
  deleteBtn: {
    marginLeft: 'auto',
    border: 'none',
    background: 'transparent',
    color: '#484f58',
    fontSize: '0.85rem',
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
              + File
            </button>
            <button
              type="button"
              style={styles.actionBtn}
              onClick={() => folderInputRef.current?.click()}
              disabled={uploading}
              title="Upload an entire folder"
            >
              {uploading ? 'Uploading...' : 'Folder'}
            </button>
            <button
              type="button"
              style={styles.actionBtn}
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              title="Upload files"
            >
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
          <span>Main ({roomLanguage})</span>
        </div>

        {grouped.rootFiles.map((file) => (
          <div
            key={file.id}
            style={{ ...styles.item, ...(activeFile?.id === file.id ? styles.itemActive : {}) }}
            onClick={() => onSelectFile(file)}
            title={file.filename}
          >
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
        ))}

        {grouped.sortedDirs.map((dir) => {
          const isCollapsed = !!collapsedDirs[dir];
          return (
            <div key={dir}>
              <div style={styles.folderHeader} onClick={() => toggleDir(dir)}>
                <span>{isCollapsed ? '▸' : '▾'}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {dir}/
                </span>
              </div>
              {!isCollapsed &&
                grouped.dirs[dir].map((file) => (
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
                ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
