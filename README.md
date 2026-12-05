# CollabCode — Real-Time Collaborative Code Editor

A full-stack real-time collaborative code editor with **CRDT-based conflict-free editing**, **live cursors**, **version history**, and **Redis Pub/Sub** for horizontal scaling. Built with **FastAPI**, **React**, **Yjs**, **WebSockets**, **PostgreSQL**, and **Redis**.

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
- Support for multiple simultaneous participants

**4. Live Code Synchronization**
- WebSocket-based real-time communication
- CRDT-powered conflict-free document sync via Yjs
- Auto-reconnect with exponential backoff

**5. Syntax Highlighting**
- Python, Java, JavaScript, TypeScript, C++, Go, Rust, HTML, CSS, SQL
- Line numbers, auto indentation, code formatting
- Bracket pair colorization

**6. Save Code to PostgreSQL**
- Persistent storage in PostgreSQL
- Auto-save every 30 seconds
- Manual save with Ctrl+S shortcut
- Redis caching for fast content access

### Level 2 — Advanced Features

| Feature                     | Technology         | What It Demonstrates        |
|-----------------------------|--------------------|-----------------------------|
| Live cursor positions       | Yjs Awareness      | Real-time UI synchronization|
| User presence               | Redis              | Distributed state management|
| Role-based access           | FastAPI + PostgreSQL| Authorization               |
| Conflict-free editing       | Yjs + CRDT         | Distributed systems         |
| Code version history        | PostgreSQL          | Data management             |
| Multiple backend instances  | Redis Pub/Sub       | Horizontal scalability      |

**Conflict-Free Simultaneous Editing (CRDT)**

The most critical feature. When User A types "Hello" and User B simultaneously types "World" at the same position, a simple WebSocket broadcast would overwrite one user's changes. Yjs CRDT solves this:

```
User A's Y.Doc ←→ WebSocket ←→ Server Y.Doc ←→ WebSocket ←→ User B's Y.Doc
     ↕                                                            ↕
  Monaco Editor                                              Monaco Editor
```

Each user's Y.Doc is a Conflict-free Replicated Data Type. Edits are expressed as operations (not full text), and the CRDT merge algorithm guarantees all documents converge to the same state regardless of message ordering.

**Redis Pub/Sub Architecture**

```
           React Clients
           /          \
        User A        User B
           |            |
       FastAPI 1     FastAPI 2
           |            |
           +--- Redis --+
                 |
             PostgreSQL
```

When a Yjs update arrives at one FastAPI instance, it publishes to Redis. Other instances subscribe and apply the update, enabling horizontal scaling.

---

## Tech Stack

| Layer          | Technology                        | Purpose                    |
|----------------|-----------------------------------|----------------------------|
| Frontend       | React 18                          | User interface             |
| Code Editor    | Monaco Editor                     | VS Code-like editing       |
| CRDT           | Yjs + y-monaco + y-websocket      | Conflict-free editing      |
| Backend        | Python 3.11 + FastAPI             | APIs and business logic    |
| Real-time      | WebSockets (dual connection)      | Live communication         |
| Database       | PostgreSQL 15                     | Persistent storage         |
| Cache/PubSub   | Redis 7                           | Caching, presence, Pub/Sub |
| Authentication | JWT (python-jose + bcrypt)        | Secure login               |
| Containers     | Docker & Docker Compose           | Deployment                 |

---

## Project Structure

```
collab-code-editor/
├── backend/
│   ├── app/
│   │   ├── core/            # Config, security, database, redis
│   │   ├── models/          # User, Room, RoomParticipant, Version
│   │   ├── schemas/         # Pydantic schemas (room, user, version)
│   │   ├── routers/
│   │   │   ├── auth.py          # JWT authentication
│   │   │   ├── rooms.py         # Room CRUD + join/invite
│   │   │   ├── versions.py      # Version history CRUD
│   │   │   ├── websocket.py     # Metadata WebSocket (language, save, chat)
│   │   │   └── yjs_websocket.py # Yjs CRDT binary sync WebSocket
│   │   └── services/
│   │       ├── collaboration.py # Room presence manager
│   │       ├── yjs_server.py    # Yjs document manager + sync protocol
│   │       └── pubsub.py        # Redis Pub/Sub for multi-instance
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/      # Navbar, UserAvatar, Modals, VersionHistory
│   │   ├── contexts/        # AuthContext
│   │   ├── hooks/
│   │   │   ├── useYjs.js        # Yjs + Monaco CRDT binding
│   │   │   └── useWebSocket.js  # Metadata WebSocket hook
│   │   ├── pages/           # Login, Register, Dashboard, Room, JoinRoom
│   │   └── services/        # API client, WebSocket service
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── README.md
```

---

## Dual WebSocket Architecture

The editor uses **two WebSocket connections** per room:

| Endpoint                  | Protocol | Purpose                           |
|---------------------------|----------|-----------------------------------|
| `/ws/yjs/{room_id}`      | Binary   | Yjs CRDT document sync + cursors  |
| `/ws/room/{room_id}`     | JSON     | Language changes, save, chat, presence |

**Why two connections?**
- The Yjs sync protocol uses binary messages (lib0 encoding) for efficient CRDT updates
- Metadata like language changes and save commands are better expressed as JSON
- Separating concerns makes each endpoint simpler and more testable

---

## Getting Started

### Prerequisites

- **Docker** and **Docker Compose** installed ([Get Docker](https://docs.docker.com/get-docker/))

### Quick Start (Docker)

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

### Manual Setup

#### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Linux/Mac
# venv\Scripts\activate         # Windows
pip install -r requirements.txt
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

1. **Register** at http://localhost:3000/register
2. **Create a Room** — choose name and language
3. **Share** — copy room code or invite link
4. **Collaborate** — others join and edit simultaneously
5. **Version History** — create snapshots, preview, and restore previous versions

### Testing CRDT Conflict Resolution

1. Open the same room in two browser windows with different accounts
2. Both users type at the **same cursor position** simultaneously
3. Observe: both edits merge correctly without overwriting — this is the CRDT in action
4. Notice colored cursors showing each user's position in real-time

---

## API Endpoints

| Method | Endpoint                                      | Description               |
|--------|-----------------------------------------------|---------------------------|
| POST   | `/api/auth/register`                          | Register user             |
| POST   | `/api/auth/login`                             | Login                     |
| GET    | `/api/auth/me`                                | Current user profile      |
| POST   | `/api/rooms/`                                 | Create room               |
| GET    | `/api/rooms/`                                 | List user's rooms         |
| GET    | `/api/rooms/{id}`                             | Get room + content        |
| PUT    | `/api/rooms/{id}`                             | Update room               |
| DELETE | `/api/rooms/{id}`                             | Soft-delete room          |
| POST   | `/api/rooms/join/{code}`                      | Join by room code         |
| GET    | `/api/rooms/{id}/participants`                | List participants         |
| POST   | `/api/rooms/{id}/invite`                      | Generate invite link      |
| PUT    | `/api/rooms/{id}/save`                        | Save content to DB        |
| GET    | `/api/rooms/{id}/versions`                    | List version history      |
| POST   | `/api/rooms/{id}/versions`                    | Create version snapshot   |
| GET    | `/api/rooms/{id}/versions/{vid}`              | Get version content       |
| POST   | `/api/rooms/{id}/versions/{vid}/restore`      | Restore a version         |
| WS     | `/ws/yjs/{room_id}?token=...`                 | Yjs CRDT sync (binary)    |
| WS     | `/ws/room/{room_id}?token=...`                | Metadata (JSON)           |

---

## Key Concepts Demonstrated

### 1. CRDT (Conflict-free Replicated Data Types)
Yjs implements a CRDT that allows concurrent edits to converge deterministically. Each character insert/delete is an operation with a unique ID, enabling automatic conflict resolution.

### 2. Operational Transformation vs CRDT
This project uses CRDT (via Yjs) rather than OT. CRDTs are mathematically proven to converge, don't require a central server for transformation, and handle network partitions gracefully.

### 3. Document Synchronization
The Yjs sync protocol exchanges state vectors (compact summaries of document state) to compute minimal diffs, reducing bandwidth compared to sending full content.

### 4. Concurrent Updates
Multiple users can edit the same line simultaneously. The CRDT merge algorithm ensures all clients converge to identical state, even with network delays.

### 5. State Consistency
Redis Pub/Sub ensures that multiple backend instances stay synchronized. PostgreSQL provides durable persistence for crash recovery.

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
