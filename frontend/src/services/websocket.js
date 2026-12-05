class RoomWebSocketService {
  constructor() {
    this.ws = null;
    this.callbacks = {};
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.roomId = null;
    this.token = null;
    this._intentionalClose = false;
  }

  connect(roomId, token, callbacks) {
    this.roomId = roomId;
    this.token = token;
    this.callbacks = callbacks;
    this._intentionalClose = false;
    this.reconnectAttempts = 0;
    this._doConnect();
  }

  _doConnect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      this.ws.close();
    }

    const wsBase = (process.env.REACT_APP_API_URL || 'http://localhost:8000')
      .replace(/^http/, 'ws');
    const url = `${wsBase}/ws/room/${this.roomId}?token=${this.token}`;

    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      console.log('[WS] Connected to room', this.roomId);
      this.reconnectAttempts = 0;
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        switch (data.type) {
          case 'full_sync':
            this.callbacks.onFullSync?.(data);
            break;
          case 'code_change':
            this.callbacks.onCodeChange?.(data);
            break;
          case 'cursor_move':
            this.callbacks.onCursorMove?.(data);
            break;
          case 'user_joined':
            this.callbacks.onUserJoined?.(data);
            break;
          case 'user_left':
            this.callbacks.onUserLeft?.(data);
            break;
          case 'language_change':
            this.callbacks.onLanguageChange?.(data);
            break;
          case 'save_ack':
            this.callbacks.onSaveAck?.(data);
            break;
          case 'chat':
            this.callbacks.onChat?.(data);
            break;
          case 'join_request':
            this.callbacks.onJoinRequest?.(data);
            break;
          case 'participant_approved':
            this.callbacks.onParticipantApproved?.(data);
            break;
          case 'participant_rejected':
            this.callbacks.onParticipantRejected?.(data);
            break;
          case 'files_updated':
            this.callbacks.onFilesUpdated?.(data);
            break;
          default:
            console.log('[WS] Unknown:', data.type);
        }
      } catch (err) {
        console.error('[WS] Parse error:', err);
      }
    };

    this.ws.onclose = (event) => {
      console.log('[WS] Connection closed', event.code, event.reason);
      if (!this._intentionalClose && this.reconnectAttempts < this.maxReconnectAttempts) {
        const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 16000);
        console.log(`[WS] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts + 1})`);
        this.reconnectAttempts++;
        setTimeout(() => this._doConnect(), delay);
      }
    };

    this.ws.onerror = () => {
      this.callbacks.onError?.({ message: 'WebSocket error' });
    };
  }

  sendCodeChange(content) {
    this._send({ type: 'code_change', content });
  }

  sendCursorMove(lineNumber, column) {
    this._send({ type: 'cursor_move', lineNumber, column });
  }

  sendLanguageChange(language) {
    this._send({ type: 'language_change', language });
  }

  sendSave(content) {
    this._send({ type: 'save', content });
  }

  sendChat(message) {
    this._send({ type: 'chat', message });
  }

  _send(data) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  disconnect() {
    this._intentionalClose = true;
    this.ws?.close();
    this.ws = null;
  }

  isConnected() {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

const wsService = new RoomWebSocketService();
export default wsService;
