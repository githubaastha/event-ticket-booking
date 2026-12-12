import os

import pytest
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker

from app.database import Base
import app.models 

load_dotenv()


@pytest.fixture(scope="session")
def engine():
    url = os.environ["TEST_DATABASE_URL"]
    # Safety guard: never run drop_all against a non-test database.
    assert make_url(url).database.endswith("_test"), "TEST_DATABASE_URL must point to a *_test database"
    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture
def db_session(engine):
    """Fresh tables for every test."""
    Base.metadata.drop_all(engine)  # clears leftovers from a crashed run
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine)()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(engine)