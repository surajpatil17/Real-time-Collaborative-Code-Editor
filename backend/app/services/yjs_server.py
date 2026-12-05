import pycrdt
import logging
from typing import Dict, Optional
from fastapi import WebSocket

logger = logging.getLogger(__name__)

# Yjs protocol message types (matches y-protocols/sync)
MSG_SYNC = 0
MSG_AWARENESS = 1

# Sync sub-types
SYNC_STEP1 = 0   # Client sends state vector
SYNC_STEP2 = 1   # Response with diff/update
SYNC_UPDATE = 2   # Incremental update


# --- lib0 encoding helpers (compatible with y-protocols) ---

def write_var_uint(num: int) -> bytes:
    """Encode unsigned integer as variable-length bytes (lib0 format)."""
    buf = bytearray()
    while num > 0x7f:
        buf.append(0x80 | (num & 0x7f))
        num >>= 7
    buf.append(num & 0x7f)
    return bytes(buf)


def read_var_uint(data: bytes, offset: int = 0) -> tuple:
    """Decode variable-length unsigned integer. Returns (value, new_offset)."""
    num = 0
    shift = 0
    while offset < len(data):
        b = data[offset]
        num |= (b & 0x7f) << shift
        offset += 1
        if b < 0x80:
            break
        shift += 7
    return num, offset


def read_var_uint8_array(data: bytes, offset: int = 0) -> tuple:
    """Read variable-length byte array (lib0 format). Returns (bytes, new_offset)."""
    length, offset = read_var_uint(data, offset)
    return data[offset:offset + length], offset + length


def write_var_uint8_array(arr: bytes) -> bytes:
    """Write variable-length byte array (lib0 format)."""
    return write_var_uint(len(arr)) + arr


class YjsDocument:
    """Server-side Yjs document for a single room.

    Handles the Yjs binary sync protocol using pycrdt:
    - Maintains a Doc that mirrors the shared state
    - Sends full state to new clients on connect
    - Receives and applies client updates
    - Broadcasts updates to all other connected clients
    """

    def __init__(self, room_id: str):
        self.room_id = room_id
        self.ydoc = pycrdt.Doc()
        # Register the shared text type
        self.ydoc["content"] = self._ytext = pycrdt.Text()
        self.connections: Dict[str, WebSocket] = {}
        self.awareness_states: Dict[str, bytes] = {}
        self._initialized = False

    def initialize_content(self, content: str):
        """Load initial content from database into the Doc (only once)."""
        if self._initialized:
            return
        if content:
            current = str(self._ytext)
            if len(current) == 0:
                self._ytext += content
        self._initialized = True

    def get_content(self) -> str:
        """Extract plain text content from Doc."""
        return str(self._ytext)

    def replace_content(self, content: str):
        """Replace current text content in Doc (e.g. on file re-upload)."""
        self._ytext.clear()
        if content:
            self._ytext += content
        self._initialized = True

    async def add_connection(self, user_id: str, websocket: WebSocket):
        """Add a client and perform initial sync."""
        self.connections[user_id] = websocket

        # Send sync step 1: our state vector (client will reply with diff we need)
        sv = self.ydoc.get_state()
        step1_msg = bytes([MSG_SYNC, SYNC_STEP1]) + write_var_uint8_array(sv)
        await websocket.send_bytes(step1_msg)

        # Also send sync step 2 with our full state (so new client gets everything)
        full_update = self.ydoc.get_update()
        step2_msg = bytes([MSG_SYNC, SYNC_STEP2]) + write_var_uint8_array(full_update)
        await websocket.send_bytes(step2_msg)

        # Send existing awareness states to new client
        for uid, state_data in self.awareness_states.items():
            if uid != user_id:
                try:
                    await websocket.send_bytes(state_data)
                except Exception:
                    pass

        logger.info(f"[Yjs] User {user_id} synced to room {self.room_id}")

    def remove_connection(self, user_id: str):
        """Remove a client connection."""
        self.connections.pop(user_id, None)
        self.awareness_states.pop(user_id, None)

    async def handle_message(self, user_id: str, data: bytes):
        """Route incoming binary message to the appropriate handler."""
        if len(data) < 1:
            return

        msg_type = data[0]

        if msg_type == MSG_SYNC:
            await self._handle_sync(user_id, data)
        elif msg_type == MSG_AWARENESS:
            await self._handle_awareness(user_id, data)
        else:
            logger.warning(f"[Yjs] Unknown message type {msg_type} from {user_id}")

    async def _handle_sync(self, user_id: str, data: bytes):
        """Handle Yjs sync protocol messages."""
        if len(data) < 2:
            return

        sync_type = data[1]

        if sync_type == SYNC_STEP1:
            # Client sends its state vector → respond with diff they need
            try:
                state_vector, _ = read_var_uint8_array(data, 2)
                update = self.ydoc.get_update(state_vector)
                response = bytes([MSG_SYNC, SYNC_STEP2]) + write_var_uint8_array(update)
                ws = self.connections.get(user_id)
                if ws:
                    await ws.send_bytes(response)
            except Exception as e:
                logger.error(f"[Yjs] Error handling sync step 1: {e}")

        elif sync_type == SYNC_STEP2:
            # Client sends diff (response to our step 1) → apply to our doc
            try:
                update, _ = read_var_uint8_array(data, 2)
                if len(update) > 0:
                    self.ydoc.apply_update(update)
            except Exception as e:
                logger.error(f"[Yjs] Error applying sync step 2: {e}")

        elif sync_type == SYNC_UPDATE:
            # Incremental update from client editing → apply and broadcast
            try:
                update, _ = read_var_uint8_array(data, 2)
                if len(update) > 0:
                    self.ydoc.apply_update(update)
                # Broadcast raw message to all OTHER clients
                await self._broadcast(data, exclude=user_id)
            except Exception as e:
                logger.error(f"[Yjs] Error handling sync update: {e}")

    async def _handle_awareness(self, user_id: str, data: bytes):
        """Handle awareness messages (cursor positions, user presence)."""
        # Store the raw awareness data for this user
        self.awareness_states[user_id] = data
        # Broadcast to all other clients
        await self._broadcast(data, exclude=user_id)

    async def _broadcast(self, data: bytes, exclude: Optional[str] = None):
        """Send binary data to all connected clients except excluded user."""
        disconnected = []
        for uid, ws in self.connections.items():
            if uid == exclude:
                continue
            try:
                await ws.send_bytes(data)
            except Exception:
                disconnected.append(uid)
        for uid in disconnected:
            self.remove_connection(uid)

    @property
    def connection_count(self) -> int:
        return len(self.connections)


class YjsServer:
    """Manages Yjs documents for all rooms."""

    def __init__(self):
        self.documents: Dict[str, YjsDocument] = {}

    def get_or_create(self, room_id: str) -> YjsDocument:
        """Get existing or create new Yjs document for a room."""
        if room_id not in self.documents:
            self.documents[room_id] = YjsDocument(room_id)
        return self.documents[room_id]

    def get_document(self, room_id: str) -> Optional[YjsDocument]:
        """Get document if it exists."""
        return self.documents.get(room_id)

    def cleanup_room(self, room_id: str):
        """Remove room document if no connections remain."""
        doc = self.documents.get(room_id)
        if doc and doc.connection_count == 0:
            del self.documents[room_id]
            logger.info(f"[Yjs] Cleaned up room {room_id}")


# Singleton
yjs_server = YjsServer()
