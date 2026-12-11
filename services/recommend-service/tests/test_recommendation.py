from fastapi.testclient import TestClient
from app.main import app


def test_health_check():
    with TestClient(app) as client:
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json() == {"status": "healthy"}


def test_recommend_endpoint():
    with TestClient(app) as client:
        response = client.post(
            "/api/recommendations",
            json={"resume": "Python backend developer", "topK": 50, "topN": 5},
        )
        assert response.status_code == 200
        data = response.json()
        assert "recommendations" in data
