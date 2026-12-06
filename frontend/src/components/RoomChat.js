import React, { useState, useEffect, useRef } from 'react';
import { getChatHistory } from '../services/api';

const styles = {
  panel: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: 'var(--bg-panel)',
    color: 'var(--text-secondary)',
    overflow: 'hidden',
  },
  header: {
    padding: '10px 14px',
    borderBottom: '1px solid var(--border)',
    fontSize: 11.5,
    fontWeight: 600,
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    letterSpacing: '0.05em',
  },
  messages: {
    flex: 1,
    overflow: 'auto',
    padding: '10px 14px',
  },
  message: {
    marginBottom: 10,
    fontSize: 13,
  },
  msgUser: {
    fontWeight: 600,
    marginRight: 6,
  },
  msgText: {
    color: 'var(--text-primary)',
    wordBreak: 'break-word',
  },
  msgTime: {
    fontSize: 11,
    color: 'var(--text-muted)',
    marginLeft: 6,
  },
  inputRow: {
    display: 'flex',
    gap: 6,
    padding: '10px 14px',
    borderTop: '1px solid var(--border)',
    flexShrink: 0,
  },
  input: {
    flex: 1,
    padding: '7px 10px',
    background: 'var(--bg-canvas)',
    border: '1px solid var(--border)',
    borderRadius: 6,
    color: 'var(--text-primary)',
    fontSize: 12.5,
    outline: 'none',
  },
  sendBtn: {
    padding: '7px 13px',
    borderRadius: 6,
    border: 'none',
    background: 'var(--grad-primary)',
    color: '#fff',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
    flexShrink: 0,
  },
  empty: {
    fontSize: 12.5,
    color: 'var(--text-muted)',
    textAlign: 'center',
    padding: 24,
  },
};

export default function RoomChat({ sendChat, messages, roomId, onLoadHistory }) {
  const [text, setText] = useState('');
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const messagesEndRef = useRef(null);

  // Load chat history from PostgreSQL on mount
  useEffect(() => {
    if (roomId && !historyLoaded && onLoadHistory) {
      getChatHistory(roomId, 100)
        .then((res) => {
          if (res.data && res.data.length > 0) {
            onLoadHistory(res.data);
          }
          setHistoryLoaded(true);
        })
        .catch(() => setHistoryLoaded(true));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!text.trim()) return;
    sendChat(text.trim());
    setText('');
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div style={styles.panel}>
      <div style={styles.header}>Chat</div>
      <div style={styles.messages}>
        {messages.length === 0 && <div style={styles.empty}>No messages yet. Start the conversation!</div>}
        {messages.map((msg, i) => (
          <div key={i} style={styles.message}>
            <span style={{ ...styles.msgUser, color: msg.color || '#2dd4bf' }}>{msg.username || 'User'}:</span>
            <span style={styles.msgText}>{msg.message}</span>
            <span style={styles.msgTime}>{formatTime(msg.timestamp)}</span>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <div style={styles.inputRow}>
        <input
          style={styles.input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Type a message..."
        />
        <button style={styles.sendBtn} onClick={handleSend}>Send</button>
      </div>
    </div>
  );
}
