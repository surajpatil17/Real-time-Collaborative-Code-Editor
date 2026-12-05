import { useState, useEffect, useRef, useCallback } from 'react';
import wsService from '../services/websocket';
import toast from 'react-hot-toast';

export default function useRoomWebSocket(roomId, token) {
  const [isConnected, setIsConnected] = useState(false);
  const [activeUsers, setActiveUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  const onCodeChangeRef = useRef(null);
  const onCursorMoveRef = useRef(null);
  const onFullSyncRef = useRef(null);
  const onLanguageChangeRef = useRef(null);
  const onSaveAckRef = useRef(null);
  const onChatRef = useRef(null);
  const onJoinRequestRef = useRef(null);
  const onParticipantApprovedRef = useRef(null);
  const onParticipantRejectedRef = useRef(null);
  const onFilesUpdatedRef = useRef(null);

  useEffect(() => {
    if (!roomId || !token) return;

    wsService.connect(roomId, token, {
      onFullSync: (data) => {
        setIsConnected(true);
        setActiveUsers(data.active_users || []);
        setCurrentUser(data.current_user || null);
        onFullSyncRef.current?.(data);
      },
      onCodeChange: (data) => {
        onCodeChangeRef.current?.(data);
      },
      onCursorMove: (data) => {
        onCursorMoveRef.current?.(data);
      },
      onUserJoined: (data) => {
        setActiveUsers(data.active_users || []);
        if (data.username) {
          toast(`${data.username} joined the room`, {
            icon: '\u{1F7E2}',
            duration: 2000,
          });
        }
      },
      onUserLeft: (data) => {
        setActiveUsers(data.active_users || []);
        if (data.username) {
          toast(`${data.username} left the room`, {
            icon: '\u{1F534}',
            duration: 2000,
          });
        }
      },
      onLanguageChange: (data) => {
        onLanguageChangeRef.current?.(data);
      },
      onSaveAck: (data) => {
        onSaveAckRef.current?.(data);
      },
      onChat: (data) => {
        onChatRef.current?.(data);
      },
      onJoinRequest: (data) => {
        onJoinRequestRef.current?.(data);
      },
      onParticipantApproved: (data) => {
        onParticipantApprovedRef.current?.(data);
      },
      onParticipantRejected: (data) => {
        onParticipantRejectedRef.current?.(data);
      },
      onFilesUpdated: (data) => {
        onFilesUpdatedRef.current?.(data);
      },
      onError: (data) => {
        console.error('[useWebSocket] Error:', data);
      },
    });

    const interval = setInterval(() => {
      setIsConnected(wsService.isConnected());
    }, 2000);

    return () => {
      clearInterval(interval);
      wsService.disconnect();
      setIsConnected(false);
      setActiveUsers([]);
    };
  }, [roomId, token]);

  const sendCodeChange = useCallback((content) => {
    wsService.sendCodeChange(content);
  }, []);

  const sendCursorMove = useCallback((lineNumber, column) => {
    wsService.sendCursorMove(lineNumber, column);
  }, []);

  const sendLanguageChange = useCallback((language) => {
    wsService.sendLanguageChange(language);
  }, []);

  const sendSave = useCallback((content) => {
    wsService.sendSave(content);
  }, []);

  const sendChat = useCallback((message) => {
    wsService.sendChat(message);
  }, []);

  return {
    isConnected,
    activeUsers,
    currentUser,
    sendCodeChange,
    sendCursorMove,
    sendLanguageChange,
    sendSave,
    sendChat,
    onCodeChangeRef,
    onCursorMoveRef,
    onFullSyncRef,
    onLanguageChangeRef,
    onSaveAckRef,
    onChatRef,
    onJoinRequestRef,
    onParticipantApprovedRef,
    onParticipantRejectedRef,
    onFilesUpdatedRef,
  };
}
