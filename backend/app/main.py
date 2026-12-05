import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import init_db
from app.core.redis import close_redis, init_redis
from app.routers import auth, documents, websocket

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting up...")
    await init_db()
    logger.info("Database tables created")
    await init_redis()
    logger.info("Redis connected")
    yield
    # Shutdown
    logger.info("Shutting down...")
    await close_redis()
    logger.info("Redis connection closed")


app = FastAPI(
    title="Collaborative Code Editor API",
    description="Real-time collaborative code editing platform",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(websocket.router)


@app.get("/")
async def root():
    return {"message": "Collaborative Code Editor API"}


@app.get("/api/health")
async def health_check():
    return {"status": "healthy"}
