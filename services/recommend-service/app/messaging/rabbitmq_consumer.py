import asyncio
import json
import logging
from typing import Any, Dict

import aio_pika
from aio_pika.abc import AbstractIncomingMessage

from app.utils.text_cleaner import clean_text

logger = logging.getLogger(__name__)
JOB_EVENTS = ("job.created", "job.updated", "job.status_changed", "job.deleted")


def _format_value(value: Any) -> str:
    """Convert any field value (scalar, list, dict) into a readable string."""
    if value is None:
        return ""
    if isinstance(value, (list, tuple, set)):
        items = [_format_value(v) for v in value]
        return ", ".join(item for item in items if item)
    if isinstance(value, dict):
        items = [f"{k}: {_format_value(v)}" for k, v in value.items() if _format_value(v)]
        return "; ".join(items)
    return str(value).strip()


def _is_id_or_key_field(key: str) -> bool:
    """Return True if the field name represents an ID or foreign key."""
    lower = key.lower()
    return lower == "id" or lower.endswith("id") or lower.endswith("_id")


def build_jd_text(job_data: Dict[str, Any]) -> str:
    """Convert all non-empty, non-ID fields of jobPost into a single normalized text."""
    parts = []
    for key, value in job_data.items():
        if _is_id_or_key_field(key):
            continue
        formatted = _format_value(value)
        if formatted:
            parts.append(f"{key}: {formatted}")
    return clean_text("\n".join(parts))


class JobRabbitMQConsumer:
    """Consumes job lifecycle events from RabbitMQ and syncs Qdrant index."""

    def __init__(
        self,
        rabbitmq_url: str,
        exchange_name: str,
        queue_name: str,
        job_catalog,
    ):
        self.rabbitmq_url = rabbitmq_url
        self.exchange_name = exchange_name
        self.queue_name = queue_name
        self.job_catalog = job_catalog
        self.connection = None
        self.channel = None
        self._stop_event = asyncio.Event()

    async def handle_message(self, message: AbstractIncomingMessage) -> None:
        async with message.process(requeue=False):
            try:
                payload = json.loads(message.body.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                logger.error("Malformed RabbitMQ message: %s", exc)
                return

            routing_key = message.routing_key or ""
            job_data = payload.get("data", payload) if isinstance(payload, dict) else {}
            job_id = str(job_data.get("jobId") or job_data.get("id") or "")

            if not job_id:
                logger.warning("Skipping message without jobId (routing_key=%s)", routing_key)
                return

            if routing_key in JOB_EVENTS:
                await asyncio.to_thread(self.job_catalog.sync, [job_id])
                logger.info("Deleted job %s from Qdrant", job_id)

    async def start(self) -> None:
        while not self._stop_event.is_set():
            try:
                self.connection = await aio_pika.connect_robust(self.rabbitmq_url)
                self.channel = await self.connection.channel()
                await self.channel.set_qos(prefetch_count=10)

                exchange = await self.channel.declare_exchange(
                    self.exchange_name,
                    aio_pika.ExchangeType.TOPIC,
                    durable=True,
                )
                queue = await self.channel.declare_queue(self.queue_name, durable=True)

                for key in JOB_EVENTS:
                    await queue.bind(exchange, routing_key=key)

                await queue.consume(self.handle_message)
                logger.info(
                    "RabbitMQ consumer started on exchange=%s queue=%s",
                    self.exchange_name,
                    self.queue_name,
                )
                await self._stop_event.wait()
            except asyncio.CancelledError:
                break
            except Exception as exc:
                logger.warning("RabbitMQ connection error: %s. Retrying in 5s...", exc)
                await asyncio.sleep(5)

    async def stop(self) -> None:
        self._stop_event.set()
        if self.connection and not self.connection.is_closed:
            await self.connection.close()
