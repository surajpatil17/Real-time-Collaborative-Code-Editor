# CollabCode — Real-Time Collaborative Code Editor

A full-stack real-time collaborative code editor where multiple users can edit code simultaneously with live synchronization, built with **FastAPI**, **React**, **WebSockets**, **PostgreSQL**, and **Redis**.

---

## Features

- **Real-time collaboration** — Multiple users editing the same document simultaneously with instant sync via WebSockets
- **Live cursors** — See other users' cursor positions in real-time with colored indicators
- **Monaco Editor** — The same editor that powers VS Code, with syntax highlighting, autocomplete, and minimap
- **Multi-language support** — Python, JavaScript, TypeScript, Java, C++, Go, Rust, HTML, CSS, SQL
- **Authentication** — JWT-based registration and login
- **Document management** — Create, edit, delete, and organize code documents
- **Access control** — Share documents with collaborators (read/write permissions)
- **Auto-save** — Changes are cached in Redis and periodically persisted to PostgreSQL
- **Active user presence** — See who's currently editing a document

---

## Tech Stack

| Layer      | Technology                        |
|------------|-----------------------------------|
| Frontend   | React 18, Monaco Editor, Axios    |
| Backend    | Python 3.11, FastAPI, Uvicorn     |
| WebSockets | FastAPI WebSockets (native)       |
| Database   | PostgreSQL 15                     |
| Cache      | Redis 7                           |
| Auth       | JWT (python-jose) + bcrypt        |
| Container  | Docker & Docker Compose           |

---

## Project Structure

```
collab-code-editor/
├── backend/
│   ├── app/
│   │   ├── core/           # Config, security, database, redis
│   │   ├── models/         # SQLAlchemy models (User, Document)
│   │   ├── schemas/        # Pydantic request/response schemas
│   │   ├── routers/        # API routes (auth, documents, websocket)
│   │   └── services/       # Collaboration manager (WebSocket logic)
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/     # Navbar, UserAvatar, CreateDocumentModal
│   │   ├── contexts/       # AuthContext (login state)
│   │   ├── hooks/          # useWebSocket custom hook
│   │   ├── pages/          # Login, Register, Dashboard, Editor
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
# 1. Clone or navigate to the project directory
cd "Code editor project"

# 2. Start all services
docker-compose up --build

# 3. Open in browser
#    Frontend:  http://localhost:3000
#    Backend:   http://localhost:8000
#    API Docs:  http://localhost:8000/docs
```

That's it! Docker Compose will start PostgreSQL, Redis, the backend, and the frontend automatically.

### Manual Setup (Without Docker)

#### Backend

```bash
# 1. Navigate to backend
cd backend

# 2. Create virtual environment
python -m venv venv
source venv/bin/activate        # Linux/Mac
# venv\Scripts\activate         # Windows

# 3. Install dependencies
pip install -r requirements.txt

# 4. Make sure PostgreSQL and Redis are running locally
#    Update .env with your connection strings if needed

# 5. Start the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend

```bash
# 1. Navigate to frontend
cd frontend

# 2. Install dependencies
npm install

# 3. Start the dev server
npm start
```

---

## Usage

1. **Register** — Create an account at http://localhost:3000/register
2. **Create a document** — Click "+ New Document" on the dashboard, choose a title and language
3. **Start editing** — Click on any document to open the Monaco editor
4. **Share with others** — Use the sidebar "Share" section to add collaborators by email
5. **Collaborate live** — Open the same document in another browser/tab with a different account to see real-time sync

---

## API Endpoints

| Method | Endpoint                           | Description              |
|--------|------------------------------------|--------------------------|
| POST   | `/api/auth/register`               | Register a new user      |
| POST   | `/api/auth/login`                  | Login and get JWT token  |
| GET    | `/api/auth/me`                     | Get current user profile |
| POST   | `/api/documents/`                  | Create a document        |
| GET    | `/api/documents/`                  | List user's documents    |
| GET    | `/api/documents/{id}`              | Get document with content|
| PUT    | `/api/documents/{id}`              | Update a document        |
| DELETE | `/api/documents/{id}`              | Delete a document        |
| POST   | `/api/documents/{id}/collaborators`| Add a collaborator       |
| GET    | `/api/documents/{id}/collaborators`| List collaborators       |
| WS     | `/ws/{document_id}?token=...`      | WebSocket for real-time  |

Interactive API docs available at **http://localhost:8000/docs** (Swagger UI).

---

## Environment Variables

### Backend (`backend/.env`)

| Variable                     | Default                          | Description              |
|------------------------------|----------------------------------|--------------------------|
| `DATABASE_URL`               | `postgresql+asyncpg://...`       | PostgreSQL connection    |
| `REDIS_URL`                  | `redis://localhost:6379/0`       | Redis connection         |
| `SECRET_KEY`                 | (change this!)                   | JWT signing key          |
| `ALGORITHM`                  | `HS256`                          | JWT algorithm            |
| `ACCESS_TOKEN_EXPIRE_MINUTES`| `1440`                           | Token expiry (24 hours)  |

### Frontend (`frontend/.env`)

| Variable             | Default                   | Description          |
|----------------------|---------------------------|----------------------|
| `REACT_APP_API_URL`  | `http://localhost:8000`   | Backend API URL      |
| `REACT_APP_WS_URL`   | `ws://localhost:8000`     | WebSocket URL        |

---

## Architecture

```
┌──────────────┐     HTTP/WS      ┌──────────────┐
│    React     │ ◄──────────────► │   FastAPI    │
│   Frontend   │    Port 3000     │   Backend    │
│  (Monaco)    │                  │  Port 8000   │
└──────────────┘                  └──────┬───────┘
                                         │
                                    ┌────┴────┐
                                    │         │
                              ┌─────▼──┐  ┌──▼─────┐
                              │  Redis │  │PostgreSQL│
                              │ Cache  │  │   DB    │
                              │  6379  │  │  5432   │
                              └────────┘  └─────────┘
```

- **WebSocket** handles real-time code sync and cursor positions
- **Redis** caches the latest document content for fast access
- **PostgreSQL** stores users, documents, and permissions persistently
- **JWT** tokens authenticate both HTTP and WebSocket connections
