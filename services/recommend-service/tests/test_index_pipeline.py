import asyncio
import json
from contextlib import asynccontextmanager
from types import SimpleNamespace

import httpx
from aio_pika.exceptions import ChannelPreconditionFailed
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
    monkeypatch.setattr(settings, "INTERNAL_SERVICE_KEY", "test-internal-key")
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
        assert request.headers.get("x-internal-service-key") == "test-internal-key"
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


def test_declare_queue_safe_recreates_on_precondition_failed():
    deleted = []
    declared = []

    class FakeChannel:
        def __init__(self, fail_first=False):
            self.fail_first = fail_first

        async def set_qos(self, prefetch_count):
            assert prefetch_count == 10

        async def declare_exchange(self, name, exchange_type, durable=True):
            return SimpleNamespace(name=name)

        async def get_queue(self, name, *, ensure=True):
            assert ensure is False

            class FakeQueue:
                async def delete(self, *, if_unused=False, if_empty=False):
                    assert if_unused is False and if_empty is False
                    deleted.append(name)

            return FakeQueue()

        async def declare_queue(self, name, durable=True, arguments=None):
            if self.fail_first:
                self.fail_first = False
                raise ChannelPreconditionFailed("PRECONDITION_FAILED - inequivalent arg")
            declared.append((name, durable, arguments))
            return SimpleNamespace(name=name)

    class FakeConnection:
        async def channel(self):
            return FakeChannel(fail_first=False)

    consumer = JobRabbitMQConsumer("amqp://broker", "job_exchange", "recommend_service_job_queue", None)
    consumer.connection = FakeConnection()
    consumer.channel = FakeChannel(fail_first=True)

    queue, refreshed = asyncio.run(
        consumer._declare_queue_safe(
            "recommend_service_job_queue",
            durable=True,
            arguments={"x-dead-letter-exchange": "job_exchange.dlx"},
        )
    )
    assert queue.name == "recommend_service_job_queue"
    assert refreshed is not None
    assert deleted == ["recommend_service_job_queue"]
    assert declared == [(
        "recommend_service_job_queue",
        True,
        {"x-dead-letter-exchange": "job_exchange.dlx"},
    )]
