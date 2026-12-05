import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import init_db
from app.core.redis import close_redis, init_redis
from app.routers import auth, rooms, websocket, versions, yjs_websocket, ai, executor, github, files
from app.services.pubsub import pubsub_manager

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting up...")
    await init_db()
    logger.info("Database tables created")
    await init_redis()
    logger.info("Redis connected")
    await pubsub_manager.start()
    logger.info("Redis Pub/Sub manager started")
    yield
    logger.info("Shutting down...")
    await pubsub_manager.stop()
    await close_redis()
    logger.info("Shut down complete")


app = FastAPI(
    title="Collaborative Code Editor API",
    description="Real-time collaborative code editing with Yjs CRDT, AI assistance, and code execution",
    version="3.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Core routers
app.include_router(auth.router)
app.include_router(rooms.router)
app.include_router(files.router)
app.include_router(websocket.router)
app.include_router(yjs_websocket.router)
app.include_router(versions.router)

# Level 3 routers
app.include_router(ai.router)
app.include_router(executor.router)
app.include_router(github.router)


@app.get("/")
async def root():
    return {"message": "Collaborative Code Editor API v3 — AI-powered"}


@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "features": [
            "yjs-crdt", "redis-pubsub", "version-history",
            "ai-suggestions", "ai-explain", "ai-debug", "ai-tests",
            "code-execution", "github-integration",
        ],
    }
