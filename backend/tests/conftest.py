import os

import pytest
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker

from app.database import Base
import app.models 
from fastapi.testclient import TestClient

from app.database import Base, get_db
from app.main import app as fastapi_app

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

@pytest.fixture
def client(db_session):
    """TestClient whose requests use the same test-database session as the test."""

    def override_get_db():
        yield db_session

    fastapi_app.dependency_overrides[get_db] = override_get_db
    with TestClient(fastapi_app) as test_client:
        yield test_client
    fastapi_app.dependency_overrides.clear()