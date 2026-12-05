# CollabCode — Real-Time Collaborative Code Editor

A full-stack real-time collaborative code editor with **conflict-free editing (Yjs CRDT)**, **live cursors**, **version history**, and **multi-instance scaling (Redis Pub/Sub)**. Built with **FastAPI**, **React**, **Monaco Editor**, **WebSockets**, **PostgreSQL**, and **Redis**.

---

## Features

### Level 1 — Core Features

**1. User Registration and Login**
- Register using email and password
- Secure bcrypt password hashing
- JWT authentication with protected routes

**2. Create and Manage Coding Rooms**
- Create coding rooms with name and language
- Auto-generated unique room codes (8-char)
- Delete and rename rooms
- Generate shareable invitation links

**3. Multiple Users Joining the Same Room**
- Join rooms using room code or invite link
- Display connected users with colored indicators
- Support for multiple simultaneous participants (up to 10 per room)

**4. Live Code Synchronization**
- WebSocket-based real-time communication
- Broadcast code changes to all room participants
- Synchronized editor content across all users
- Auto-reconnect with exponential backoff

**5. Syntax Highlighting**
- Python, Java, JavaScript, TypeScript, C++, Go, Rust, HTML, CSS, SQL
- Line numbers, auto indentation, bracket pair colorization

**6. Save Code to PostgreSQL**
- Persistent file storage in PostgreSQL
- Auto-save every 30 seconds
- Manual save with Ctrl+S shortcut
- Redis caching for fast content access

### Level 2 — Advanced Features

**7. Conflict-Free Collaborative Editing (Yjs CRDT)**
- Yjs CRDT (Conflict-free Replicated Data Type) for simultaneous editing
- No overwrites — concurrent edits merge automatically
- Binary sync protocol between browser and server
- y-monaco binding keeps Monaco Editor and Y.Doc in sync
- Incremental updates (not full content) for minimal bandwidth

**8. Live Cursor Positions & User Presence**
- Real-time remote cursor display via Yjs awareness protocol
- Each user gets a unique cursor color with username label
- Cursor positions update in real-time as users navigate
- User presence tracked via Redis (online/offline status)

**9. Code Version History**
- Create named snapshots of your code at any point
- View previous versions in a preview modal
- Restore any version (replaces current code for all users)
- Version numbering with timestamps

**10. Multi-Instance Scaling (Redis Pub/Sub)**
- Redis Pub/Sub enables multiple backend instances
- Yjs document updates broadcast across all instances
- Awareness state synchronized across server nodes
- Horizontal scaling without sticky sessions

**11. Role-Based Access Control**
- Room roles: Owner, Editor, Viewer
- Owners can remove participants and manage rooms
- Version history actions restricted by role

---

## Tech Stack

| Layer          | Technology                        | Purpose                              |
|----------------|-----------------------------------|--------------------------------------|
| Frontend       | React 18                          | User interface                       |
| Code Editor    | Monaco Editor                     | VS Code-like editing                 |
| CRDT           | Yjs + y-monaco + y-websocket      | Conflict-free collaborative editing  |
| Backend        | Python 3.11 + FastAPI             | APIs and business logic              |
| Real-time      | Dual WebSockets                   | Yjs binary sync + JSON metadata      |
| Database       | PostgreSQL 15                     | Persistent storage                   |
| Cache / PubSub | Redis 7                           | Caching, presence, Pub/Sub scaling   |
| Authentication | JWT (python-jose + bcrypt)        | Secure login                         |
| Containers     | Docker & Docker Compose           | Deployment                           |

---

## Project Structure

```
collab-code-editor/
├── backend/
│   ├── app/
│   │   ├── core/           # Config, security, database, redis
│   │   ├── models/         # User, Room, RoomParticipant, Version
│   │   ├── schemas/        # Pydantic request/response schemas
│   │   ├── routers/        # auth, rooms, websocket, yjs_websocket, versions
│   │   └── services/       # collaboration, yjs_server (CRDT), pubsub (Redis)
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/     # Navbar, UserAvatar, CreateRoom, JoinRoom, VersionHistory
│   │   ├── contexts/       # AuthContext (login state)
│   │   ├── hooks/          # useRoomWebSocket, useYjs (CRDT hook)
│   │   ├── pages/          # Login, Register, Dashboard, Room, JoinRoom
│   │   └── services/       # API client, WebSocket service
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── README.md
```

---

## Getting Started

### Prerequisites

- **Docker** and **Docker Compose** installed ([Get Docker](https://docs.docker.com/get-docker/))

### Quick Start (Docker — Recommended)

```bash
# 1. Clone the repository
git clone https://github.com/surajpatil17/Real-time-Collaborative-Code-Editor.git
cd Real-time-Collaborative-Code-Editor

# 2. Start all services
docker-compose up --build

# 3. Open in browser
#    Frontend:  http://localhost:3000
#    Backend:   http://localhost:8000
#    API Docs:  http://localhost:8000/docs
```

Docker Compose starts PostgreSQL, Redis, the backend, and the frontend automatically.

### Manual Setup (Without Docker)

#### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Linux/Mac
# venv\Scripts\activate         # Windows
pip install -r requirements.txt

# Make sure PostgreSQL and Redis are running locally
# Update .env if needed

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend

```bash
cd frontend
npm install
npm start
```

---

## Usage

1. **Register** — Create an account at http://localhost:3000/register
2. **Create a Room** — Click "+ Create Room" on the dashboard, choose a name and language
3. **Start Coding** — Click on any room to open the Monaco editor
4. **Share the Room** — Copy the room code or invite link from the sidebar
5. **Collaborate** — Others join via room code or invite link; changes sync in real-time
6. **Version History** — Expand the sidebar panel to create snapshots and restore versions

### Collaboration Test

1. Open http://localhost:3000 in two browser windows
2. Register two different accounts
3. Create a room in one window
4. Copy the room code and join from the other window
5. Both users see live cursor positions and simultaneous editing without conflicts

---

## Architecture

```
┌──────────────────┐   Yjs Binary WS    ┌──────────────────────┐
│   React Frontend │◄═══════════════════►│   FastAPI Backend    │
│   Monaco Editor  │   /ws/yjs/{room}    │   (Instance 1)       │
│                  │                     │                      │
│  • y-monaco bind │   Metadata WS       │  • Yjs Server (CRDT) │
│  • Yjs awareness │◄──────────────────►│  • Auth (JWT)        │
│  • VersionHistory│   /ws/room/{room}   │  • Room CRUD         │
│                  │                     │  • Version History   │
│  • CRDT synced   │   HTTP REST         │  • WebSocket Hub     │
│    indicator     │◄──────────────────►│                      │
└──────────────────┘   Port 3000→8000    └──────────┬───────────┘
                                                    │
                                           ┌────────┴────────┐
                                           │                 │
                                     ┌─────▼─────┐    ┌─────▼───────┐
                                     │   Redis   │    │ PostgreSQL  │
                                     │  Pub/Sub  │    │   Database  │
                                     │   6379    │    │    5432     │
                                     └─────┬─────┘    └─────────────┘
                                           │
                                     ┌─────▼───────────────┐
                                     │ FastAPI Backend      │
                                     │ (Instance 2, 3...)   │
                                     │ Scaled horizontally  │
                                     └─────────────────────┘

Dual WebSocket Architecture:
  /ws/yjs/{room_id}  — Binary Yjs sync protocol (CRDT document, awareness/cursors)
  /ws/room/{room_id} — JSON metadata (language changes, save, chat, presence)

Redis: Pub/Sub for multi-instance sync, content caching, user presence
PostgreSQL: Users, rooms, participants, saved code, version history
```

---

## Yjs CRDT — How It Works

```
User A types "Hello"          User B types "World" (simultaneously)
      │                              │
      ▼                              ▼
 Y.Doc (A)                     Y.Doc (B)
      │                              │
      └──► WebSocket ◄──────────────►┘
              │
        Server Y.Doc
        (merges both)
              │
      ┌───────┴───────┐
      ▼               ▼
 Y.Doc (A)       Y.Doc (B)
 "HelloWorld"    "HelloWorld"     ← Both converge to same result
```

Each Y.Doc maintains a unique client ID and uses vector clocks to track changes. The CRDT algorithm ensures all replicas converge to the same state regardless of message ordering, making conflict resolution completely automatic.

---

## API Endpoints

| Method | Endpoint                                 | Description                        |
|--------|------------------------------------------|------------------------------------|
| POST   | `/api/auth/register`                     | Register a new user                |
| POST   | `/api/auth/login`                        | Login and get JWT token            |
| GET    | `/api/auth/me`                           | Get current user profile           |
| POST   | `/api/rooms/`                            | Create a room                      |
| GET    | `/api/rooms/`                            | List user's rooms                  |
| GET    | `/api/rooms/{id}`                        | Get room with content              |
| PUT    | `/api/rooms/{id}`                        | Update room name/language          |
| DELETE | `/api/rooms/{id}`                        | Delete room (soft delete)          |
| POST   | `/api/rooms/join/{room_code}`            | Join room by code                  |
| GET    | `/api/rooms/{id}/participants`           | List participants                  |
| POST   | `/api/rooms/{id}/invite`                 | Generate invite link               |
| DELETE | `/api/rooms/{id}/participants/{user_id}` | Remove participant                 |
| PUT    | `/api/rooms/{id}/save`                   | Save code content                  |
| GET    | `/api/rooms/{id}/versions`               | List version snapshots             |
| POST   | `/api/rooms/{id}/versions`               | Create a version snapshot          |
| GET    | `/api/rooms/{id}/versions/{vid}`         | Get version content                |
| POST   | `/api/rooms/{id}/versions/{vid}/restore` | Restore a version                  |
| WS     | `/ws/yjs/{room_id}?token=...`            | Yjs binary sync (CRDT + cursors)   |
| WS     | `/ws/room/{room_id}?token=...`           | JSON metadata (language, save, chat)|

Interactive API docs at **http://localhost:8000/docs** (Swagger UI).

---

## WebSocket Protocol

### Yjs Binary WebSocket (`/ws/yjs/{room_id}`)

Handles CRDT document synchronization using the Yjs binary protocol:

| Message Type | Value | Description                                    |
|--------------|-------|------------------------------------------------|
| MSG_SYNC     | 0     | Document sync (state vector exchange, updates) |
| MSG_AWARENESS| 1     | Cursor positions, user info, selections        |

Sync subtypes: STEP1 (state vector), STEP2 (diff response), UPDATE (incremental)

### Metadata WebSocket (`/ws/room/{room_id}`)

JSON messages for non-document data:

| Type              | Direction       | Description                              |
|-------------------|-----------------|------------------------------------------|
| `full_sync`       | Server → Client | Initial language, active users           |
| `language_change` | Bidirectional   | Language switch notification             |
| `user_joined`     | Server → Client | New user connected                       |
| `user_left`       | Server → Client | User disconnected                        |
| `save`            | Client → Server | Persist content to database              |
| `save_ack`        | Server → Client | Save confirmation                        |
| `chat`            | Bidirectional   | In-room chat message                     |

---

## Environment Variables

### Backend (`backend/.env`)

| Variable                      | Default                    | Description            |
|-------------------------------|----------------------------|------------------------|
| `DATABASE_URL`                | `postgresql+asyncpg://...` | PostgreSQL connection  |
| `REDIS_URL`                   | `redis://localhost:6379/0` | Redis connection       |
| `SECRET_KEY`                  | (change in production!)    | JWT signing key        |
| `ALGORITHM`                   | `HS256`                    | JWT algorithm          |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440`                     | Token expiry (24hrs)   |

### Frontend (`frontend/.env`)

| Variable            | Default                 | Description     |
|---------------------|-------------------------|-----------------|
| `REACT_APP_API_URL` | `http://localhost:8000`  | Backend API URL |
| `REACT_APP_WS_URL`  | `ws://localhost:8000`    | WebSocket URL   |
