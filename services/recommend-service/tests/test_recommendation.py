from types import SimpleNamespace

from fastapi.testclient import TestClient

from app.main import app


def test_health_check():
    client = TestClient(app)
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_recommend_endpoint(monkeypatch):
    def recommend(*, resume, top_k, top_n):
        assert (resume, top_k, top_n) == ("Python backend developer", 50, 5)
        return [{"jobId": "test-job", "score": 0.9}]

    monkeypatch.setattr(
        app.state, "recommendation_service", SimpleNamespace(recommend=recommend), raising=False
    )
    response = TestClient(app).post(
        "/api/recommendations",
        json={"resume": "Python backend developer", "topK": 50, "topN": 5},
    )
    assert response.status_code == 200
    assert response.json() == {"recommendations": [{"jobId": "test-job", "score": 0.9, "rank": 1}]}


def test_blank_resume_is_rejected():
    response = TestClient(app).post("/api/recommendations", json={"resume": "  "})
    assert response.status_code == 400
