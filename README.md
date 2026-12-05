# CollabCode — Real-Time Collaborative Code Editor

A full-stack real-time collaborative code editor where multiple users can join coding rooms and edit code simultaneously with live synchronization, built with **FastAPI**, **React**, **WebSockets**, **PostgreSQL**, and **Redis**.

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
- Auto-reconnect with exponential backoff (handles connection interruptions)

**5. Syntax Highlighting**
- Python, Java, JavaScript, TypeScript, C++, Go, Rust, HTML, CSS, SQL
- Line numbers
- Auto indentation and formatting
- Bracket pair colorization

**6. Save Code to PostgreSQL**
- Persistent file storage in PostgreSQL
- Auto-save every 30 seconds
- Manual save with Ctrl+S shortcut
- Redis caching for fast content access

---

## Tech Stack

| Layer          | Technology                        | Purpose                    |
|----------------|-----------------------------------|----------------------------|
| Frontend       | React 18                          | User interface             |
| Code Editor    | Monaco Editor                     | VS Code-like editing       |
| Backend        | Python 3.11 + FastAPI             | APIs and business logic    |
| Real-time      | WebSockets                        | Live communication         |
| Database       | PostgreSQL 15                     | Persistent storage         |
| Cache          | Redis 7                           | Content caching & presence |
| Authentication | JWT (python-jose + bcrypt)        | Secure login               |
| Containers     | Docker & Docker Compose           | Deployment                 |

---

## Project Structure

```
collab-code-editor/
├── backend/
│   ├── app/
│   │   ├── core/           # Config, security, database, redis
│   │   ├── models/         # SQLAlchemy models (User, Room, RoomParticipant)
│   │   ├── schemas/        # Pydantic request/response schemas
│   │   ├── routers/        # API routes (auth, rooms, websocket)
│   │   └── services/       # Room connection manager, Redis helpers
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/     # Navbar, UserAvatar, CreateRoomModal, JoinRoomModal
│   │   ├── contexts/       # AuthContext (login state)
│   │   ├── hooks/          # useRoomWebSocket custom hook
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

### Collaboration Test

1. Open http://localhost:3000 in two browser windows
2. Register two different accounts
3. Create a room in one window
4. Copy the room code and join from the other window
5. Both users should see synchronized code changes in real-time

---

## API Endpoints

| Method | Endpoint                                 | Description                |
|--------|------------------------------------------|----------------------------|
| POST   | `/api/auth/register`                     | Register a new user        |
| POST   | `/api/auth/login`                        | Login and get JWT token    |
| GET    | `/api/auth/me`                           | Get current user profile   |
| POST   | `/api/rooms/`                            | Create a room              |
| GET    | `/api/rooms/`                            | List user's rooms          |
| GET    | `/api/rooms/{id}`                        | Get room with content      |
| PUT    | `/api/rooms/{id}`                        | Update room name/language  |
| DELETE | `/api/rooms/{id}`                        | Delete room (soft delete)  |
| POST   | `/api/rooms/join/{room_code}`            | Join room by code          |
| GET    | `/api/rooms/{id}/participants`           | List participants          |
| POST   | `/api/rooms/{id}/invite`                 | Generate invite link       |
| DELETE | `/api/rooms/{id}/participants/{user_id}` | Remove participant         |
| PUT    | `/api/rooms/{id}/save`                   | Save code content          |
| WS     | `/ws/room/{room_id}?token=...`           | WebSocket for real-time    |

Interactive API docs at **http://localhost:8000/docs** (Swagger UI).

---

## Architecture

```
┌──────────────────┐    HTTP/WS     ┌──────────────────┐
│   React Frontend │◄──────────────►│  FastAPI Backend  │
│   Monaco Editor  │   Port 3000    │    Port 8000      │
│                  │                │                    │
│  • Room Dashboard│                │  • Auth (JWT)      │
│  • Code Editor   │                │  • Room CRUD       │
│  • User Presence │                │  • WebSocket Hub   │
└──────────────────┘                └────────┬───────────┘
                                             │
                                      ┌──────┴──────┐
                                      │             │
                                ┌─────▼───┐   ┌────▼──────┐
                                │  Redis  │   │PostgreSQL  │
                                │  Cache  │   │   DB       │
                                │  6379   │   │   5432     │
                                └─────────┘   └───────────┘

Redis: Content caching, user presence, cursor positions
PostgreSQL: Users, rooms, participants, saved code
WebSocket: Real-time code sync, cursor tracking, language changes
```

---

## WebSocket Message Types

| Type              | Direction    | Description                              |
|-------------------|--------------|------------------------------------------|
| `full_sync`       | Server → Client | Initial content, language, active users |
| `code_change`     | Bidirectional   | Code content update                     |
| `cursor_move`     | Bidirectional   | Cursor position with user color         |
| `language_change` | Bidirectional   | Language switch notification            |
| `user_joined`     | Server → Client | New user connected                      |
| `user_left`       | Server → Client | User disconnected                       |
| `save`            | Client → Server | Persist content to database             |
| `save_ack`        | Server → Client | Save confirmation                       |
| `chat`            | Bidirectional   | In-room chat message                    |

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
