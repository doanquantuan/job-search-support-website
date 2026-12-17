import asyncio
import json
from contextlib import asynccontextmanager
from types import SimpleNamespace

import httpx
from qdrant_client import QdrantClient

from app.core.config import settings
from app.messaging.rabbitmq_consumer import JobRabbitMQConsumer, build_jd_text
from app.repositories.qdrant_repository import QdrantRepository
from app.services.job_catalog import JobCatalog
from app.services.recommendation_service import RecommendationService
from app.services.reranking_service import RerankingService
from app.services.retrieval_service import RetrievalService


def test_catalog_event_index_and_rerank(monkeypatch):
    monkeypatch.setattr(settings, "JOB_SERVICE_URL", "http://jobs")
    monkeypatch.setattr(
        "app.repositories.qdrant_repository.QdrantClient", lambda **_: QdrantClient(":memory:")
    )
    repository = QdrantRepository("http://qdrant", None, "jobs")
    repository.ensure_collection(2)
    repository.ensure_collection(2)
    repository.upsert_job("outdated", [0.0, 1.0], {
        "jd_id": "outdated", "jd_text": "Previously indexed", "status": "PUBLISHED"
    })
    repository.upsert_job("draft", [1.0, 0.0], {
        "jd_id": "draft", "jd_text": "Draft", "status": "DRAFT"
    })

    published = {"job-1": {"jobId": "job-1", "title": "Dev", "skills": ["Python"]}}
    vectorized = []

    def api(request):
        assert request.url.path == "/api/v1/jobs/internal/recommendation-index"
        ids = request.url.params.get("ids")
        subset = [published[key] for key in ids.split(",") if key in published] if ids else list(published.values())
        return httpx.Response(200, json={"data": {"jobs": subset, "nextCursor": None}})

    def encode(text):
        vectorized.append(text)
        return [1.0, 0.0]

    @asynccontextmanager
    async def process(*, requeue):
        assert requeue is False
        yield

    with httpx.Client(transport=httpx.MockTransport(api)) as client:
        encoder = SimpleNamespace(encode=encode)
        catalog = JobCatalog(client, encoder, repository)
        catalog.refresh()
        assert set(repository.all_job_ids()) == {"job-1"}
        assert catalog.cards([]) == {}
        assert catalog.cards(["job-1"]) == published

        catalog.sync(["job-1"])
        assert len(vectorized) == 1
        repository.upsert_job("draft", [1.0, 0.0], {
            "jd_id": "draft", "jd_text": "Draft", "status": "DRAFT"
        })

        def predict(pairs):
            assert pairs == [("Python dev", "title: Dev skills: Python")]
            return [0.75]

        ranker = RerankingService(SimpleNamespace(predict=predict))
        recommend = RecommendationService(RetrievalService(encoder, repository), ranker)
        assert recommend.recommend(" Python\n dev ", top_k=5, top_n=1) == [
            {"jobId": "job-1", "score": 0.75}
        ]

        consumer = JobRabbitMQConsumer("amqp://broker", "jobs", "recommended", catalog)
        for invalid in (b"{bad JSON", b"{}", b"[]"):
            asyncio.run(consumer.handle_message(SimpleNamespace(
                body=invalid, routing_key="job.updated", process=process
            )))
        published.pop("job-1")
        asyncio.run(consumer.handle_message(SimpleNamespace(
            body=json.dumps({"data": {"jobId": "job-1"}}).encode(),
            routing_key="job.deleted",
            process=process,
        )))
        assert list(repository.all_job_ids()) == ["draft"]
        assert recommend.recommend("") == []


def test_job_message_text_skips_ids_and_normalizes_nested_values():
    result = build_jd_text({
        "id": "abc",
        "title": " Python\n developer ",
        "skills": ["FastAPI", {"level": "Senior", "extra": None}],
        "empty": None,
    })
    assert result == "title: Python developer skills: FastAPI, level: Senior"
