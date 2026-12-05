import React, { useState, useEffect, useRef } from 'react';
import { getChatHistory } from '../services/api';

const styles = {
  panel: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: '#171b21',
    color: '#a0aec0',
    overflow: 'hidden',
  },
  header: {
    padding: '10px 14px',
    borderBottom: '1px solid #282e36',
    fontSize: '0.78rem',
    fontWeight: 500,
    color: '#64748b',
    letterSpacing: '0.02em',
  },
  messages: {
    flex: 1,
    overflow: 'auto',
    padding: '8px 14px',
  },
  message: {
    marginBottom: 8,
    fontSize: '0.82rem',
  },
  msgUser: {
    fontWeight: 500,
    marginRight: 6,
  },
  msgText: {
    color: '#e2e8f0',
    wordBreak: 'break-word',
  },
  msgTime: {
    fontSize: '0.68rem',
    color: '#64748b',
    marginLeft: 6,
  },
  inputRow: {
    display: 'flex',
    gap: 6,
    padding: '8px 14px',
    borderTop: '1px solid #282e36',
    flexShrink: 0,
  },
  input: {
    flex: 1,
    padding: '7px 10px',
    background: '#0f1116',
    border: '1px solid #282e36',
    borderRadius: 4,
    color: '#e2e8f0',
    fontSize: '0.82rem',
    outline: 'none',
  },
  sendBtn: {
    padding: '7px 12px',
    borderRadius: 4,
    border: 'none',
    background: '#22c55e',
    color: '#fff',
    fontSize: '0.78rem',
    fontWeight: 500,
    cursor: 'pointer',
    flexShrink: 0,
  },
  empty: {
    fontSize: '0.78rem',
    color: '#64748b',
    textAlign: 'center',
    padding: 20,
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
