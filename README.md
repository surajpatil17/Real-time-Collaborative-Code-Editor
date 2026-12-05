# CollabCode — Real-Time Collaborative Code Editor

A full-stack real-time collaborative code editor with **CRDT-based conflict-free editing**, **AI code assistance** (Google Gemini), **sandboxed code execution** (Docker), **GitHub integration**, **live cursors**, **version history**, and **Redis Pub/Sub** for horizontal scaling. Built with **FastAPI**, **React**, **Yjs**, **WebSockets**, **PostgreSQL**, and **Redis**.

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

### Level 3 — AI & Developer Productivity

| Feature                     | Technology               | What It Demonstrates            |
|-----------------------------|--------------------------|----------------------------------|
| AI Code Suggestions         | Google Gemini API        | LLM-powered code completion      |
| AI Code Explanation         | Google Gemini API        | Code analysis + complexity       |
| AI Bug Detection            | Google Gemini API        | Static analysis via LLM          |
| AI Unit Test Generation     | Google Gemini API        | Automated test scaffolding       |
| Sandboxed Code Execution    | Docker containers        | Secure isolation + resource limits|
| GitHub Integration          | GitHub OAuth + REST API  | Version control workflow          |
| Room Chat                   | WebSocket (JSON channel) | Real-time team communication      |

**AI Code Assistance (Google Gemini)**

The editor provides four AI-powered tools accessible from the right panel:

- **Suggest** — context-aware code completion at cursor position
- **Explain** — detailed explanation with algorithm identification, time & space complexity
- **Debug** — bug detection with severity levels, line numbers, and fix suggestions
- **Tests** — generates comprehensive unit tests with edge case coverage

**Sandboxed Code Execution (Docker)**

Code runs in isolated Docker containers with strict security:

```
User Code → Backend → Docker Container (isolated)
                         ├── Network: disabled
                         ├── Memory: 128MB limit
                         ├── CPU: 50% limit
                         ├── Timeout: 10 seconds
                         ├── User: nobody (no root)
                         └── Privileges: no escalation
```

Supported languages: Python, JavaScript, TypeScript, Java, C++, Go, Rust.

**GitHub Integration**

Full GitHub workflow from within the editor:

- OAuth login to connect your GitHub account
- Browse repositories and import files directly into the editor
- Commit and push code changes back to any repository
- Branch management (list, create)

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
| AI             | Google Gemini API                 | Code assistance            |
| Execution      | Docker containers                 | Sandboxed code runner      |
| VCS            | GitHub OAuth + REST API           | Version control            |
| Containers     | Docker & Docker Compose           | Deployment                 |

---

## Project Structure

```
collab-code-editor/
├── backend/
│   ├── app/
│   │   ├── core/            # Config, security, database, redis
│   │   ├── models/          # User, Room, RoomParticipant, Version
│   │   ├── schemas/
│   │   │   ├── room.py          # Room/participant schemas
│   │   │   ├── user.py          # User schemas
│   │   │   ├── version.py       # Version schemas
│   │   │   ├── ai.py            # AI request/response schemas
│   │   │   ├── executor.py      # Code execution schemas
│   │   │   └── github.py        # GitHub integration schemas
│   │   ├── routers/
│   │   │   ├── auth.py          # JWT authentication
│   │   │   ├── rooms.py         # Room CRUD + join/invite
│   │   │   ├── versions.py      # Version history CRUD
│   │   │   ├── websocket.py     # Metadata WebSocket (language, save, chat)
│   │   │   ├── yjs_websocket.py # Yjs CRDT binary sync WebSocket
│   │   │   ├── ai.py            # AI endpoints (suggest, explain, debug, tests)
│   │   │   ├── executor.py      # Code execution endpoint
│   │   │   └── github.py        # GitHub OAuth + repo management
│   │   └── services/
│   │       ├── collaboration.py # Room presence manager
│   │       ├── yjs_server.py    # Yjs document manager + sync protocol
│   │       ├── pubsub.py        # Redis Pub/Sub for multi-instance
│   │       ├── ai_service.py    # Google Gemini AI integration
│   │       ├── code_executor.py # Docker sandbox code execution
│   │       └── github_service.py # GitHub OAuth + API client
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.js        # Navigation bar
│   │   │   ├── UserAvatar.js    # User avatar component
│   │   │   ├── VersionHistory.js # Version history panel
│   │   │   ├── AIPanel.js       # AI assistant (suggest/explain/debug/tests)
│   │   │   ├── ExecutionPanel.js # Code execution output
│   │   │   ├── GitHubPanel.js   # GitHub integration panel
│   │   │   └── RoomChat.js      # Room chat component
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
- **Google Gemini API Key** (optional, for AI features) — [Get key](https://aistudio.google.com/apikey)
- **GitHub OAuth App** (optional, for GitHub integration) — [Create app](https://github.com/settings/developers)

### Quick Start (Docker)

```bash
# 1. Clone the repository
git clone https://github.com/surajpatil17/Real-time-Collaborative-Code-Editor.git
cd Real-time-Collaborative-Code-Editor

# 2. Set environment variables (optional — AI & GitHub features)
export GEMINI_API_KEY=your-gemini-key
export GITHUB_CLIENT_ID=your-github-client-id
export GITHUB_CLIENT_SECRET=your-github-client-secret

# 3. Start all services
docker-compose up --build

# 4. Open in browser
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

# Edit .env with your API keys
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
5. **AI Assistant** — use the right panel for code suggestions, explanations, bug detection, and test generation
6. **Run Code** — click "Run" in the toolbar to execute code in a secure Docker sandbox
7. **GitHub** — connect your account to browse repos, import files, and commit/push
8. **Chat** — use the chat tab to communicate with collaborators in real-time
9. **Version History** — create snapshots, preview, and restore previous versions

### Testing CRDT Conflict Resolution

1. Open the same room in two browser windows with different accounts
2. Both users type at the **same cursor position** simultaneously
3. Observe: both edits merge correctly without overwriting — this is the CRDT in action
4. Notice colored cursors showing each user's position in real-time

---

## API Endpoints

### Authentication & Rooms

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

### AI Assistance

| Method | Endpoint                     | Description                        |
|--------|------------------------------|------------------------------------|
| POST   | `/api/ai/suggest`            | AI code suggestion at cursor       |
| POST   | `/api/ai/explain`            | Explain code + complexity analysis |
| POST   | `/api/ai/debug`              | Detect bugs and suggest fixes      |
| POST   | `/api/ai/generate-tests`     | Generate unit tests                |

### Code Execution

| Method | Endpoint                     | Description                        |
|--------|------------------------------|------------------------------------|
| POST   | `/api/execute/run`           | Execute code in Docker sandbox     |

### GitHub Integration

| Method | Endpoint                                        | Description                  |
|--------|-------------------------------------------------|------------------------------|
| GET    | `/api/github/oauth/url`                         | Get GitHub OAuth URL         |
| POST   | `/api/github/oauth/callback`                    | Exchange code for token      |
| GET    | `/api/github/repos`                             | List user's repositories     |
| GET    | `/api/github/repos/{owner}/{repo}/contents`     | Browse repo files            |
| GET    | `/api/github/repos/{owner}/{repo}/file`         | Get file content             |
| POST   | `/api/github/commit`                            | Commit and push code         |
| GET    | `/api/github/repos/{owner}/{repo}/branches`     | List branches                |
| POST   | `/api/github/repos/branch`                      | Create a new branch          |

### WebSocket

| Protocol | Endpoint                          | Description                            |
|----------|-----------------------------------|----------------------------------------|
| WS       | `/ws/yjs/{room_id}?token=...`    | Yjs CRDT sync (binary)                |
| WS       | `/ws/room/{room_id}?token=...`   | Metadata: language, save, chat (JSON)  |

---

## Key Concepts Demonstrated

### 1. CRDT (Conflict-free Replicated Data Types)
Yjs implements a CRDT that allows concurrent edits to converge deterministically. Each character insert/delete is an operation with a unique ID, enabling automatic conflict resolution.

### 2. Operational Transformation vs CRDT
This project uses CRDT (via Yjs) rather than OT. CRDTs are mathematically proven to converge, don't require a central server for transformation, and handle network partitions gracefully.

### 3. Document Synchronization
The Yjs sync protocol exchanges state vectors (compact summaries of document state) to compute minimal diffs, reducing bandwidth compared to sending full content.

### 4. AI-Assisted Development
Google Gemini provides context-aware code assistance: completions aware of cursor position, explanations with Big-O complexity, bug detection with severity classification, and test generation with edge case coverage.

### 5. Secure Code Execution
Docker containers provide OS-level isolation with cgroup resource limits, disabled networking, dropped capabilities, and non-root execution — defense in depth for running untrusted code.

### 6. OAuth 2.0 Integration
GitHub OAuth demonstrates the authorization code flow: redirect to provider, exchange code for token, use token for API access. The token stays client-side (sessionStorage) for security.

### 7. Concurrent Updates & State Consistency
Redis Pub/Sub ensures that multiple backend instances stay synchronized. PostgreSQL provides durable persistence for crash recovery.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable                      | Default                    | Description                |
|-------------------------------|----------------------------|----------------------------|
| `DATABASE_URL`                | `postgresql+asyncpg://...` | PostgreSQL connection      |
| `REDIS_URL`                   | `redis://localhost:6379/0` | Redis connection           |
| `SECRET_KEY`                  | (change in production!)    | JWT signing key            |
| `ALGORITHM`                   | `HS256`                    | JWT algorithm              |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440`                     | Token expiry (24hrs)       |
| `GEMINI_API_KEY`              | (empty)                    | Google Gemini API key      |
| `GEMINI_MODEL`                | `gemini-2.0-flash`         | Gemini model name          |
| `DOCKER_HOST`                 | `unix:///var/run/docker.sock` | Docker socket path      |
| `EXECUTION_TIMEOUT`           | `10`                       | Code execution timeout (s) |
| `EXECUTION_MEMORY_LIMIT`      | `128m`                     | Container memory limit     |
| `GITHUB_CLIENT_ID`            | (empty)                    | GitHub OAuth client ID     |
| `GITHUB_CLIENT_SECRET`        | (empty)                    | GitHub OAuth client secret |
| `GITHUB_REDIRECT_URI`         | `http://localhost:3000/github/callback` | OAuth redirect |

### Frontend (`frontend/.env`)

| Variable            | Default                 | Description     |
|---------------------|-------------------------|-----------------|
| `REACT_APP_API_URL` | `http://localhost:8000`  | Backend API URL |
| `REACT_APP_WS_URL`  | `ws://localhost:8000`    | WebSocket URL   |

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                       React Frontend                             │
│  ┌──────────┐ ┌───────────┐ ┌────────────┐ ┌────────────────┐  │
│  │  Monaco   │ │ AI Panel  │ │  GitHub    │ │  Room Chat     │  │
│  │  Editor   │ │ (Suggest/ │ │  Panel     │ │  (Real-time    │  │
│  │  + Yjs    │ │  Explain/ │ │ (OAuth/    │ │   messaging)   │  │
│  │  Binding  │ │  Debug/   │ │  Import/   │ │                │  │
│  │           │ │  Tests)   │ │  Commit)   │ │                │  │
│  └─────┬─────┘ └────┬──────┘ └─────┬──────┘ └───────┬────────┘  │
│        │             │              │                │            │
│   Yjs WS (binary) + Metadata WS (JSON) + REST API (HTTP)        │
└────────┼─────────────┼──────────────┼────────────────┼───────────┘
         │             │              │                │
┌────────┴─────────────┴──────────────┴────────────────┴───────────┐
│                      FastAPI Backend                              │
│  ┌────────────┐ ┌──────────┐ ┌───────────┐ ┌──────────────────┐ │
│  │ Yjs CRDT   │ │ AI       │ │ Code      │ │ GitHub           │ │
│  │ Server     │ │ Service  │ │ Executor  │ │ Service          │ │
│  │ (y-py)     │ │ (Gemini) │ │ (Docker)  │ │ (OAuth + API)    │ │
│  └──────┬─────┘ └────┬─────┘ └─────┬─────┘ └────────┬─────────┘ │
│         │            │              │                │            │
│    ┌────┴────┐  ┌────┴────┐  ┌──────┴──────┐  ┌─────┴────┐     │
│    │  Redis  │  │ Gemini  │  │   Docker    │  │  GitHub  │     │
│    │ Pub/Sub │  │  API    │  │  Containers │  │   API    │     │
│    └────┬────┘  └─────────┘  └─────────────┘  └──────────┘     │
│         │                                                        │
│    ┌────┴──────┐                                                 │
│    │PostgreSQL │                                                 │
│    └───────────┘                                                 │
└──────────────────────────────────────────────────────────────────┘
```

---

## License

This project is for educational purposes.
