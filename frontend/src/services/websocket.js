class WebSocketService {
  constructor() {
    this.ws = null;
    this.callbacks = {};
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.documentId = null;
    this.token = null;
    this._intentionalClose = false;
  }

  connect(documentId, token, callbacks) {
    this.documentId = documentId;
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
    const url = `${wsBase}/ws/${this.documentId}?token=${this.token}`;

    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      console.log('[WS] Connected to document', this.documentId);
      this.reconnectAttempts = 0;
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        switch (data.type) {
          case 'full_sync':
            this.callbacks.onFullSync && this.callbacks.onFullSync(data);
            break;
          case 'code_change':
            this.callbacks.onCodeChange && this.callbacks.onCodeChange(data);
            break;
          case 'cursor_move':
            this.callbacks.onCursorMove && this.callbacks.onCursorMove(data);
            break;
          case 'user_joined':
            this.callbacks.onUserJoined && this.callbacks.onUserJoined(data);
            break;
          case 'user_left':
            this.callbacks.onUserLeft && this.callbacks.onUserLeft(data);
            break;
          case 'error':
            this.callbacks.onError && this.callbacks.onError(data);
            break;
          default:
            console.log('[WS] Unknown message type:', data.type);
        }
      } catch (err) {
        console.error('[WS] Failed to parse message:', err);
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

    this.ws.onerror = (error) => {
      console.error('[WS] Error:', error);
      this.callbacks.onError && this.callbacks.onError({ message: 'WebSocket error' });
    };
  }

  sendCodeChange(changes, cursorPosition, fullContent) {
    this._send({
      type: 'code_change',
      changes,
      cursor: cursorPosition,
      full_content: fullContent,
    });
  }

  sendCursorMove(position) {
    this._send({
      type: 'cursor_move',
      lineNumber: position.lineNumber,
      column: position.column,
    });
  }

  _send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  disconnect() {
    this._intentionalClose = true;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN;
  }
}

const wsService = new WebSocketService();
export default wsService;
