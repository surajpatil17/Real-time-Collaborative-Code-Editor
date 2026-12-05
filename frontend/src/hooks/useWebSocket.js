import { useState, useEffect, useRef, useCallback } from 'react';
import wsService from '../services/websocket';

export default function useWebSocket(documentId, token) {
  const [isConnected, setIsConnected] = useState(false);
  const [activeUsers, setActiveUsers] = useState([]);

  // Callback refs the Editor can assign to
  const onCodeChangeRef = useRef(null);
  const onCursorMoveRef = useRef(null);
  const onFullSyncRef = useRef(null);

  useEffect(() => {
    if (!documentId || !token) return;

    wsService.connect(documentId, token, {
      onFullSync: (data) => {
        setIsConnected(true);
        if (data.active_users) {
          setActiveUsers(data.active_users);
        }
        onFullSyncRef.current && onFullSyncRef.current(data);
      },
      onCodeChange: (data) => {
        onCodeChangeRef.current && onCodeChangeRef.current(data);
      },
      onCursorMove: (data) => {
        onCursorMoveRef.current && onCursorMoveRef.current(data);
      },
      onUserJoined: (data) => {
        setActiveUsers((prev) => {
          const exists = prev.some((u) => u.user_id === data.user_id);
          if (exists) return prev;
          return [...prev, { user_id: data.user_id, username: data.username }];
        });
      },
      onUserLeft: (data) => {
        setActiveUsers((prev) => prev.filter((u) => u.user_id !== data.user_id));
      },
      onError: (data) => {
        console.error('[useWebSocket] Error:', data);
      },
    });

    // Monitor connection status
    const interval = setInterval(() => {
      setIsConnected(wsService.isConnected());
    }, 2000);

    return () => {
      clearInterval(interval);
      wsService.disconnect();
      setIsConnected(false);
      setActiveUsers([]);
    };
  }, [documentId, token]);

  const sendCodeChange = useCallback((changes, cursorPosition, fullContent) => {
    wsService.sendCodeChange(changes, cursorPosition, fullContent);
  }, []);

  const sendCursorMove = useCallback((position) => {
    wsService.sendCursorMove(position);
  }, []);

  return {
    isConnected,
    activeUsers,
    sendCodeChange,
    sendCursorMove,
    onCodeChangeRef,
    onCursorMoveRef,
    onFullSyncRef,
  };
}
