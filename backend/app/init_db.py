import app.models  
from app.database import Base, engine


def main() -> None:
    """Create all tables in the database from DATABASE_URL (safe to run twice)."""
    Base.metadata.create_all(engine)
    print("Tables ready")


if __name__ == "__main__":
    main()