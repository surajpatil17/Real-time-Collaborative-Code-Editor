# Import all models so Base.metadata.create_all() discovers them
from app.models.user import User  # noqa: F401
from app.models.room import Room, RoomParticipant, RoomFile  # noqa: F401
from app.models.version import Version  # noqa: F401
