"""
Database seeder for development and testing.

Creates sample users, rooms, participants, versions, and chat messages
to populate the database for local development.

Usage:
    cd backend
    python -m scripts.seed_database
"""

import asyncio
import uuid
from datetime import datetime, timezone, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import async_session_factory, init_db
from app.core.security import get_password_hash
from app.models.user import User
from app.models.room import Room, RoomParticipant, generate_room_code
from app.models.version import Version
from app.models.chat_message import ChatMessage


# Sample data
SAMPLE_USERS = [
    {"username": "alice", "email": "alice@example.com", "password": "Alice123!"},
    {"username": "bob", "email": "bob@example.com", "password": "Bob123!"},
    {"username": "charlie", "email": "charlie@example.com", "password": "Charlie123!"},
    {"username": "diana", "email": "diana@example.com", "password": "Diana123!"},
    {"username": "eve", "email": "eve@example.com", "password": "Eve123!"},
]

SAMPLE_ROOMS = [
    {
        "name": "Python Algorithms",
        "language": "python",
        "content": '''# Binary Search Implementation
def binary_search(arr, target):
    """Search for target in sorted array using binary search.

    Time Complexity: O(log n)
    Space Complexity: O(1)
    """
    left, right = 0, len(arr) - 1

    while left <= right:
        mid = (left + right) // 2

        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1

    return -1


def merge_sort(arr):
    """Sort array using merge sort algorithm.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    if len(arr) <= 1:
        return arr

    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])

    return merge(left, right)


def merge(left, right):
    """Merge two sorted arrays into one sorted array."""
    result = []
    i = j = 0

    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            result.append(left[i])
            i += 1
        else:
            result.append(right[j])
            j += 1

    result.extend(left[i:])
    result.extend(right[j:])
    return result


# Test
if __name__ == "__main__":
    arr = [64, 34, 25, 12, 22, 11, 90]
    print(f"Original: {arr}")
    print(f"Sorted:   {merge_sort(arr)}")
    print(f"Search 22: index {binary_search(sorted(arr), 22)}")
''',
    },
    {
        "name": "React Todo App",
        "language": "javascript",
        "content": '''// Simple Todo App Component
import React, { useState } from 'react';

function TodoApp() {
  const [todos, setTodos] = useState([]);
  const [input, setInput] = useState('');

  const addTodo = () => {
    if (input.trim()) {
      setTodos([...todos, { id: Date.now(), text: input, done: false }]);
      setInput('');
    }
  };

  const toggleTodo = (id) => {
    setTodos(todos.map(t =>
      t.id === id ? { ...t, done: !t.done } : t
    ));
  };

  const deleteTodo = (id) => {
    setTodos(todos.filter(t => t.id !== id));
  };

  return (
    <div className="todo-app">
      <h1>Todo List</h1>
      <div className="input-row">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addTodo()}
          placeholder="Add a task..."
        />
        <button onClick={addTodo}>Add</button>
      </div>
      <ul>
        {todos.map(todo => (
          <li key={todo.id} className={todo.done ? 'done' : ''}>
            <span onClick={() => toggleTodo(todo.id)}>{todo.text}</span>
            <button onClick={() => deleteTodo(todo.id)}>x</button>
          </li>
        ))}
      </ul>
      <p>{todos.filter(t => !t.done).length} tasks remaining</p>
    </div>
  );
}

export default TodoApp;
''',
    },
    {
        "name": "FastAPI REST API",
        "language": "python",
        "content": '''# FastAPI CRUD Example
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional

app = FastAPI(title="Book API")

# In-memory database
books = {}
next_id = 1


class BookCreate(BaseModel):
    title: str
    author: str
    year: int
    isbn: Optional[str] = None


class Book(BookCreate):
    id: int


@app.post("/books/", response_model=Book)
def create_book(book: BookCreate):
    global next_id
    new_book = Book(id=next_id, **book.model_dump())
    books[next_id] = new_book
    next_id += 1
    return new_book


@app.get("/books/", response_model=list[Book])
def list_books(skip: int = 0, limit: int = 10):
    all_books = list(books.values())
    return all_books[skip : skip + limit]


@app.get("/books/{book_id}", response_model=Book)
def get_book(book_id: int):
    if book_id not in books:
        raise HTTPException(status_code=404, detail="Book not found")
    return books[book_id]


@app.put("/books/{book_id}", response_model=Book)
def update_book(book_id: int, book: BookCreate):
    if book_id not in books:
        raise HTTPException(status_code=404, detail="Book not found")
    updated = Book(id=book_id, **book.model_dump())
    books[book_id] = updated
    return updated


@app.delete("/books/{book_id}")
def delete_book(book_id: int):
    if book_id not in books:
        raise HTTPException(status_code=404, detail="Book not found")
    del books[book_id]
    return {"message": "Book deleted"}
''',
    },
]

SAMPLE_CHAT_MESSAGES = [
    "Hey everyone! Ready to code?",
    "Let's work on the sorting algorithm first",
    "I think we should use merge sort instead of bubble sort",
    "Good idea! Merge sort is O(n log n) which is much better",
    "I'll handle the merge function, you do the recursive part",
    "Done! Let me test it with some edge cases",
    "Looks good! What about empty arrays?",
    "Added a base case for that. LGTM!",
]


async def seed_database():
    """Populate the database with sample data."""
    print("Initializing database...")
    await init_db()

    async with async_session_factory() as db:
        try:
            # 1. Create users
            print("Creating users...")
            users = []
            for user_data in SAMPLE_USERS:
                user = User(
                    id=uuid.uuid4(),
                    username=user_data["username"],
                    email=user_data["email"],
                    hashed_password=get_password_hash(user_data["password"]),
                    is_active=True,
                    created_at=datetime.now(timezone.utc),
                )
                db.add(user)
                users.append(user)
            await db.flush()
            print(f"  Created {len(users)} users")

            # 2. Create rooms
            print("Creating rooms...")
            rooms = []
            for i, room_data in enumerate(SAMPLE_ROOMS):
                owner = users[i % len(users)]
                room = Room(
                    id=uuid.uuid4(),
                    name=room_data["name"],
                    room_code=generate_room_code(),
                    language=room_data["language"],
                    content=room_data["content"],
                    owner_id=owner.id,
                    is_active=True,
                    max_participants=10,
                    created_at=datetime.now(timezone.utc) - timedelta(days=7 - i),
                    updated_at=datetime.now(timezone.utc),
                )
                db.add(room)
                rooms.append(room)

                # Add owner as participant
                db.add(RoomParticipant(
                    room_id=room.id,
                    user_id=owner.id,
                    role="owner",
                    joined_at=datetime.now(timezone.utc) - timedelta(days=7 - i),
                ))
            await db.flush()
            print(f"  Created {len(rooms)} rooms")

            # 3. Add participants to rooms
            print("Adding participants...")
            participant_count = 0
            for room_idx, room in enumerate(rooms):
                # Add 2-3 other users as editors
                for j in range(2, min(4, len(users))):
                    user_idx = (room_idx + j) % len(users)
                    if users[user_idx].id != room.owner_id:
                        db.add(RoomParticipant(
                            room_id=room.id,
                            user_id=users[user_idx].id,
                            role="editor",
                            joined_at=datetime.now(timezone.utc) - timedelta(days=5),
                        ))
                        participant_count += 1
            await db.flush()
            print(f"  Added {participant_count} participants")

            # 4. Create version history
            print("Creating version snapshots...")
            version_count = 0
            for room in rooms:
                for v in range(1, 4):
                    version = Version(
                        id=uuid.uuid4(),
                        room_id=room.id,
                        version_number=v,
                        label=f"Version {v}" if v < 3 else "Latest stable",
                        content=room.content[:100] + f"\n# Version {v}",
                        language=room.language,
                        created_by=room.owner_id,
                        created_at=datetime.now(timezone.utc) - timedelta(days=7 - v),
                    )
                    db.add(version)
                    version_count += 1
            await db.flush()
            print(f"  Created {version_count} versions")

            # 5. Create chat messages
            print("Creating chat messages...")
            msg_count = 0
            for room in rooms:
                for i, msg_text in enumerate(SAMPLE_CHAT_MESSAGES):
                    user = users[i % len(users)]
                    msg = ChatMessage(
                        id=uuid.uuid4(),
                        room_id=room.id,
                        user_id=user.id,
                        message=msg_text,
                        created_at=datetime.now(timezone.utc) - timedelta(hours=24 - i),
                    )
                    db.add(msg)
                    msg_count += 1
            await db.flush()
            print(f"  Created {msg_count} chat messages")

            await db.commit()
            print("\nDatabase seeded successfully!")
            print(f"  Users: {len(users)}")
            print(f"  Rooms: {len(rooms)}")
            print(f"  Participants: {participant_count}")
            print(f"  Versions: {version_count}")
            print(f"  Chat messages: {msg_count}")
            print("\nSample login credentials:")
            for u in SAMPLE_USERS[:3]:
                print(f"  {u['email']} / {u['password']}")

        except Exception as e:
            await db.rollback()
            print(f"Error seeding database: {e}")
            raise


if __name__ == "__main__":
    asyncio.run(seed_database())
