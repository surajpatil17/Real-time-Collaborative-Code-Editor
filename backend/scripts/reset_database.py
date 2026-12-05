"""
Database reset utility.

Drops all tables and recreates them. USE WITH CAUTION.
Optionally seeds with sample data afterward.

Usage:
    cd backend
    python -m scripts.reset_database
    python -m scripts.reset_database --seed    # Reset and seed
"""

import asyncio
import sys

from app.core.database import Base, engine, init_db


async def reset_database(seed_after: bool = False):
    """Drop all tables and recreate them."""
    print("WARNING: This will DELETE all data in the database!")

    if "--force" not in sys.argv:
        confirm = input("Type 'yes' to confirm: ")
        if confirm.lower() != "yes":
            print("Cancelled.")
            return

    print("\nDropping all tables...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    print("All tables dropped.")

    print("Recreating tables...")
    await init_db()
    print("Tables recreated successfully.")

    if seed_after:
        print("\nSeeding database with sample data...")
        from scripts.seed_database import seed_database
        await seed_database()

    print("\nDone!")


if __name__ == "__main__":
    seed = "--seed" in sys.argv
    asyncio.run(reset_database(seed_after=seed))
