import React, { useState, useEffect, useRef } from 'react';
import { getChatHistory } from '../services/api';

const styles = {
  panel: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: '#161b22',
    color: '#c9d1d9',
    overflow: 'hidden',
  },
  header: {
    padding: '10px 14px',
    borderBottom: '1px solid #21262d',
    fontSize: '0.78rem',
    fontWeight: 600,
    textTransform: 'uppercase',
    color: '#484f58',
    letterSpacing: '0.03em',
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
    fontWeight: 600,
    marginRight: 6,
  },
  msgText: {
    color: '#c9d1d9',
    wordBreak: 'break-word',
  },
  msgTime: {
    fontSize: '0.68rem',
    color: '#484f58',
    marginLeft: 6,
  },
  inputRow: {
    display: 'flex',
    gap: 6,
    padding: '8px 14px',
    borderTop: '1px solid #21262d',
    flexShrink: 0,
  },
  input: {
    flex: 1,
    padding: '7px 10px',
    background: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: 6,
    color: '#c9d1d9',
    fontSize: '0.82rem',
    outline: 'none',
  },
  sendBtn: {
    padding: '7px 12px',
    borderRadius: 6,
    border: 'none',
    background: '#238636',
    color: '#fff',
    fontSize: '0.78rem',
    fontWeight: 600,
    cursor: 'pointer',
    flexShrink: 0,
  },
  empty: {
    fontSize: '0.78rem',
    color: '#484f58',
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
            <span style={{ ...styles.msgUser, color: msg.color || '#58a6ff' }}>{msg.username || 'User'}:</span>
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
