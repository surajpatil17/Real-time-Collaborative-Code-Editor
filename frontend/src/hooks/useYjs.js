import { useEffect, useRef, useState, useCallback } from 'react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { MonacoBinding } from 'y-monaco';

/**
 * Custom hook for Yjs CRDT integration with Monaco Editor.
 *
 * This replaces manual WebSocket code sync with conflict-free editing:
 * - Y.Doc maintains the shared document state using CRDT
 * - WebsocketProvider syncs Y.Doc across all connected clients
 * - MonacoBinding keeps Monaco editor and Y.Doc in sync
 * - Awareness protocol handles remote cursor positions
 *
 * Architecture:
 *   Browser A ←→ Y.Doc ←→ WebSocket ←→ Server Y.Doc ←→ WebSocket ←→ Y.Doc ←→ Browser B
 *
 * The CRDT ensures that even if User A and User B type at the same position
 * simultaneously, both converge to the same result without conflicts.
 *
 * @param {string} roomId - Room UUID
 * @param {string} token - JWT auth token
 * @param {React.MutableRefObject} editorRef - Ref to Monaco editor instance
 * @param {object} userInfo - {id, username, color} of current user
 * @param {string|null} fileId - Optional RoomFile UUID for per-file CRDT sync
 */
export default function useYjs(roomId, token, editorRef, userInfo, fileId = null) {
  const [yjsConnected, setYjsConnected] = useState(false);
  const [yjsUsers, setYjsUsers] = useState([]);
  const [synced, setSynced] = useState(false);

  const ydocRef = useRef(null);
  const providerRef = useRef(null);
  const bindingRef = useRef(null);

  const docKey = roomId ? (fileId ? `${roomId}__${fileId}` : roomId) : null;

  useEffect(() => {
    if (!docKey || !token || !editorRef.current) return;

    // 1. Create the Yjs document (CRDT data structure)
    //    Y.Doc is a conflict-free replicated data type that automatically
    //    merges concurrent edits from multiple users.
    const ydoc = new Y.Doc();

    // 2. Create WebSocket provider pointing to our Yjs endpoint
    //    The provider handles the Yjs sync protocol:
    //    - On connect: exchanges state vectors to sync documents
    //    - On edit: sends incremental updates (not full content)
    //    - Awareness: broadcasts cursor positions and user info
    const wsUrl =
      (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(
        /^http/,
        'ws'
      ) + '/ws/yjs';

    const provider = new WebsocketProvider(wsUrl, docKey, ydoc, {
      params: { token },
      connect: true,
      resyncInterval: 10000, // Resync every 10s for consistency
    });

    // 3. Track connection status
    provider.on('status', ({ status }) => {
      setYjsConnected(status === 'connected');
    });

    provider.on('sync', (isSynced) => {
      setSynced(isSynced);
    });

    // 4. Bind Y.Doc text to Monaco editor
    //    MonacoBinding does the heavy lifting:
    //    - Local keystrokes → Y.Text operations → broadcast to peers
    //    - Remote Y.Text updates → Monaco edit operations (no flicker)
    //    - Remote awareness states → colored cursor decorations
    const ytext = ydoc.getText('content');
    const editor = editorRef.current;
    const model = editor.getModel();
    if (model && model.getValue() !== '') {
      model.setValue('');
    }

    const binding = new MonacoBinding(
      ytext, // Yjs shared text type
      model, // Monaco editor model
      new Set([editor]), // Set of Monaco editor instances
      provider.awareness // Awareness instance for remote cursors
    );

    // 5. Set our awareness state (shows our cursor to others)
    //    The awareness protocol piggybacks on the same WebSocket.
    //    Each client broadcasts: cursor position, selection, user info.
    if (userInfo) {
      provider.awareness.setLocalStateField('user', {
        name: userInfo.username || 'Anonymous',
        color: userInfo.color || '#58a6ff',
        colorLight: (userInfo.color || '#58a6ff') + '40',
        id: userInfo.id,
      });
    }

    // 6. Track remote users from awareness states
    //    awareness.getStates() returns a Map of clientId → state.
    //    We filter out our own client and extract user info.
    const updateUsers = () => {
      const states = Array.from(provider.awareness.getStates().entries());
      const users = states
        .filter(([clientId]) => clientId !== ydoc.clientID)
        .map(([clientId, state]) => ({
          clientId,
          ...(state.user || {}),
        }))
        .filter((u) => u.name); // Only show users with names
      setYjsUsers(users);
    };

    provider.awareness.on('change', updateUsers);
    updateUsers();

    // Store refs for external access
    ydocRef.current = ydoc;
    providerRef.current = provider;
    bindingRef.current = binding;

    // Cleanup on unmount or dependency change
    return () => {
      provider.awareness.off('change', updateUsers);
      binding.destroy();
      provider.disconnect();
      provider.destroy();
      ydoc.destroy();
      ydocRef.current = null;
      providerRef.current = null;
      bindingRef.current = null;
      setYjsConnected(false);
      setYjsUsers([]);
      setSynced(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docKey, token, editorRef.current, userInfo?.id]);

  /**
   * Get current document content from Y.Doc.
   * Use this for saving to the database — the Y.Doc is the source of truth.
   */
  const getContent = useCallback(() => {
    if (ydocRef.current) {
      return ydocRef.current.getText('content').toString();
    }
    return '';
  }, []);

  return {
    yjsConnected, // Is the Yjs WebSocket connected?
    yjsUsers, // Remote users from awareness [{clientId, name, color, id}]
    synced, // Has initial CRDT sync completed?
    getContent, // Get current Y.Doc text content (for saving)
    ydocRef,
    providerRef,
  };
}
