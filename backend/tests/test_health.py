import os
import sys

import pytest

os.environ["TESTING"] = "true"

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from run import app


@pytest.fixture
def client():
    with app.test_client() as test_client:
        yield test_client


def test_health_endpoint(client):
    response = client.get("/health")

    assert response.status_code == 200

    data = response.get_json()

    assert data["application"] == "ImageFlow"
    assert data["backend"] == "online"
    assert data["storage"] == "AWS S3"
    assert data["status"] == "healthy"
