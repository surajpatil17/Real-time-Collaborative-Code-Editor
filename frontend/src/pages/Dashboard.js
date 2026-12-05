import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import CreateDocumentModal from '../components/CreateDocumentModal';
import { getDocuments, createDocument, deleteDocument } from '../services/api';

const LANG_COLORS = {
  python: '#3572A5',
  javascript: '#f1e05a',
  typescript: '#3178c6',
  java: '#b07219',
  cpp: '#f34b7d',
  go: '#00ADD8',
  rust: '#dea584',
  html: '#e34c26',
  css: '#563d7c',
  sql: '#e38c00',
};

const styles = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    background: '#0d1117',
  },
  content: {
    flex: 1,
    overflow: 'auto',
    padding: '32px 40px',
    maxWidth: 1100,
    margin: '0 auto',
    width: '100%',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  h1: {
    fontSize: '1.5rem',
    fontWeight: 600,
    color: '#f0f6fc',
  },
  newBtn: {
    padding: '8px 18px',
    borderRadius: 6,
    border: 'none',
    background: '#238636',
    color: '#fff',
    fontSize: '0.9rem',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: 16,
  },
  card: {
    background: '#161b22',
    border: '1px solid #30363d',
    borderRadius: 10,
    padding: 20,
    cursor: 'pointer',
    transition: 'border-color 0.15s, transform 0.1s',
  },
  cardTitle: {
    fontSize: '1.05rem',
    fontWeight: 600,
    color: '#f0f6fc',
    marginBottom: 10,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  cardMeta: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  langBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    fontSize: '0.8rem',
    color: '#8b949e',
  },
  langDot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
    flexShrink: 0,
  },
  date: {
    fontSize: '0.8rem',
    color: '#484f58',
  },
  deleteBtn: {
    padding: '4px 10px',
    borderRadius: 4,
    border: '1px solid transparent',
    background: 'transparent',
    color: '#8b949e',
    fontSize: '0.8rem',
    cursor: 'pointer',
  },
  empty: {
    textAlign: 'center',
    padding: 60,
    color: '#484f58',
  },
  emptyTitle: {
    fontSize: '1.2rem',
    color: '#8b949e',
    marginBottom: 8,
  },
};

export default function Dashboard() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();

  const fetchDocs = async () => {
    try {
      const res = await getDocuments();
      setDocuments(res.data);
    } catch (err) {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const handleCreate = async (data) => {
    try {
      const res = await createDocument(data);
      toast.success('Document created!');
      navigate(`/editor/${res.data.id}`);
    } catch (err) {
      toast.error('Failed to create document');
    }
  };

  const handleDelete = async (e, docId) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await deleteDocument(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      toast.success('Document deleted');
    } catch (err) {
      toast.error('Failed to delete document');
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div style={styles.page}>
      <Navbar />
      <div style={styles.content}>
        <div style={styles.header}>
          <h1 style={styles.h1}>My Documents</h1>
          <button style={styles.newBtn} onClick={() => setShowModal(true)}>
            + New Document
          </button>
        </div>

        {loading ? (
          <div style={styles.empty}>Loading...</div>
        ) : documents.length === 0 ? (
          <div style={styles.empty}>
            <div style={styles.emptyTitle}>No documents yet</div>
            <div>Create one to get started!</div>
          </div>
        ) : (
          <div style={styles.grid}>
            {documents.map((doc) => (
              <div
                key={doc.id}
                style={styles.card}
                onClick={() => navigate(`/editor/${doc.id}`)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#58a6ff';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#30363d';
                  e.currentTarget.style.transform = 'none';
                }}
              >
                <div style={styles.cardTitle}>{doc.title}</div>
                <div style={styles.langBadge}>
                  <span
                    style={{
                      ...styles.langDot,
                      background: LANG_COLORS[doc.language] || '#8b949e',
                    }}
                  />
                  {doc.language}
                </div>
                <div style={styles.cardMeta}>
                  <span style={styles.date}>{formatDate(doc.created_at)}</span>
                  <button
                    style={styles.deleteBtn}
                    onClick={(e) => handleDelete(e, doc.id)}
                    onMouseEnter={(e) => {
                      e.target.style.color = '#f85149';
                      e.target.style.borderColor = '#f85149';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.color = '#8b949e';
                      e.target.style.borderColor = 'transparent';
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <CreateDocumentModal
          onClose={() => setShowModal(false)}
          onCreate={handleCreate}
        />
      )}
    </div>
  );
}
