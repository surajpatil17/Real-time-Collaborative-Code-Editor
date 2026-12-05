# pyrefly: ignore[missing-import]
from sqlalchemy import text
# pyrefly: ignore[missing-import]
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
# pyrefly: ignore[missing-import]
from sqlalchemy.orm import declarative_base

from app.core.config import settings

engine = create_async_engine(settings.DATABASE_URL, echo=False, future=True)

async_session_factory = async_sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)

Base = declarative_base()


async def get_db():
    async with async_session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db():
    # Import all models so they are registered with Base.metadata
    import app.models.user  # noqa: F401
    import app.models.room  # noqa: F401
    import app.models.version  # noqa: F401
    import app.models.chat_message  # noqa: F401
    import app.models.ai_request  # noqa: F401
    import app.models.invitation  # noqa: F401

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        if conn.dialect.name == "postgresql":
            await conn.execute(
                text(
                    "ALTER TABLE room_participants ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'approved'"
                )
            )
