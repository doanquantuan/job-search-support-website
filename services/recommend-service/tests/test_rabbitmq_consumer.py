import asyncio
import json
from contextlib import asynccontextmanager
from types import SimpleNamespace

from app.messaging.rabbitmq_consumer import JobRabbitMQConsumer


@asynccontextmanager
async def fake_process(*, requeue):
    assert requeue is False
    yield


class RecordingExchange:
    def __init__(self):
        self.published = []

    async def publish(self, message, routing_key):
        self.published.append((routing_key, message))


def _make_consumer(sync_fn, max_retry_count=3, retry_delay_ms=2000):
    catalog = SimpleNamespace(sync=sync_fn)
    consumer = JobRabbitMQConsumer(
        "amqp://broker",
        "job_exchange",
        "recommend_job_events_queue",
        catalog,
        max_retry_count=max_retry_count,
        retry_delay_ms=retry_delay_ms,
    )
    default_exchange = RecordingExchange()
    dlx_exchange = RecordingExchange()
    consumer.channel = SimpleNamespace(default_exchange=default_exchange)
    consumer.dlx_exchange = dlx_exchange
    return consumer, default_exchange, dlx_exchange


def test_retry_with_tiered_retry_queues_and_original_routing_key():
    def failing_sync(_ids):
        raise RuntimeError("Qdrant unavailable")

    consumer, default_exchange, dlx_exchange = _make_consumer(failing_sync)
    assert consumer.retry_tiers == (
        ("recommend_job_events_queue.retry.1", 2000),
        ("recommend_job_events_queue.retry.2", 4000),
        ("recommend_job_events_queue.retry.3", 8000),
    )
    body = json.dumps({"data": {"jobId": "job-42"}}).encode("utf-8")

    asyncio.run(
        consumer.handle_message(
            SimpleNamespace(
                body=body,
                routing_key="job.created",
                headers={"x-trace-id": "trace-py-123"},
                process=fake_process,
            )
        )
    )
    asyncio.run(
        consumer.handle_message(
            SimpleNamespace(
                body=body,
                routing_key="recommend_job_events_queue",
                headers={"x-retry-count": 1, "x-original-routing-key": "job.created"},
                process=fake_process,
            )
        )
    )

    assert len(dlx_exchange.published) == 0
    assert len(default_exchange.published) == 2
    retry1_rk, retry1_msg = default_exchange.published[0]
    retry2_rk, retry2_msg = default_exchange.published[1]
    assert retry1_rk == "recommend_job_events_queue.retry.1"
    assert retry1_msg.headers["x-retry-count"] == 1
    assert retry1_msg.headers["x-original-routing-key"] == "job.created"
    assert retry1_msg.headers["x-trace-id"] == "trace-py-123"
    assert retry1_msg.correlation_id == "trace-py-123"
    assert retry1_msg.headers["x-last-error"] == "Qdrant unavailable"
    assert retry1_msg.properties.expiration is None
    assert retry2_rk == "recommend_job_events_queue.retry.2"
    assert retry2_msg.headers["x-retry-count"] == 2


def test_routes_to_dlq_after_max_retries():
    def failing_sync(_ids):
        raise RuntimeError("Persistent failure")

    consumer, default_exchange, dlx_exchange = _make_consumer(failing_sync, max_retry_count=3)
    body = json.dumps({"data": {"jobId": "job-99"}}).encode("utf-8")

    asyncio.run(
        consumer.handle_message(
            SimpleNamespace(
                body=body,
                routing_key="recommend_job_events_queue",
                headers={"x-retry-count": 3, "x-original-routing-key": "job.updated"},
                process=fake_process,
            )
        )
    )

    assert len(default_exchange.published) == 0
    assert len(dlx_exchange.published) == 1
    dlq_rk, dlq_msg = dlx_exchange.published[0]
    assert dlq_rk == "job.updated"
    assert dlq_msg.headers["x-error-message"] == "Persistent failure"
    assert dlq_msg.headers["x-failed-queue"] == "recommend_job_events_queue"
    assert dlq_msg.headers["x-non-retryable"] is False


def test_malformed_and_missing_job_id_go_directly_to_dlq():
    synced = []
    consumer, default_exchange, dlx_exchange = _make_consumer(lambda ids: synced.extend(ids))

    asyncio.run(
        consumer.handle_message(
            SimpleNamespace(body=b"{invalid json", routing_key="job.created", headers={}, process=fake_process)
        )
    )
    asyncio.run(
        consumer.handle_message(
            SimpleNamespace(body=b'{"data": {}}', routing_key="job.created", headers={}, process=fake_process)
        )
    )

    assert synced == []
    assert len(default_exchange.published) == 0
    assert len(dlx_exchange.published) == 2
    assert all(msg.headers["x-non-retryable"] is True for _, msg in dlx_exchange.published)
