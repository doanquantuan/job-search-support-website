import asyncio
import json
import logging
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional, Sequence

import aio_pika
from aio_pika.abc import AbstractIncomingMessage
from aio_pika.exceptions import ChannelPreconditionFailed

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
        max_retry_count: int = 3,
        retry_delay_ms: int = 2000,
        max_retry_delay_ms: int = 60000,
        retry_delays_ms: Sequence[int] | None = None,
    ):
        self.rabbitmq_url = rabbitmq_url
        self.exchange_name = exchange_name
        self.queue_name = queue_name
        self.dlx_exchange_name = f"{exchange_name}.dlx"
        self.dlq_name = f"{queue_name}.dlq"
        if retry_delays_ms is not None and len(retry_delays_ms) > 0:
            self.retry_delays_ms = tuple(int(d) for d in retry_delays_ms)
        else:
            self.retry_delays_ms = tuple(
                min(retry_delay_ms * (2 ** idx), max_retry_delay_ms)
                for idx in range(max(0, max_retry_count))
            )
        self.retry_tiers = tuple(
            (f"{queue_name}.retry.{idx + 1}", ttl)
            for idx, ttl in enumerate(self.retry_delays_ms)
        )
        self.job_catalog = job_catalog
        self.max_retry_count = len(self.retry_tiers)
        self.retry_delay_ms = retry_delay_ms
        self.max_retry_delay_ms = max_retry_delay_ms
        self.connection = None
        self.channel = None
        self.dlx_exchange = None
        self._stop_event = asyncio.Event()

    async def _publish_to_retry(
        self,
        body: bytes,
        headers: Dict[str, Any],
        routing_key: str,
        next_retry: int,
        retry_queue_name: str,
        error_message: str,
        trace_id: str,
    ) -> None:
        retry_headers = {
            **headers,
            "x-trace-id": trace_id,
            "x-retry-count": next_retry,
            "x-original-routing-key": routing_key,
            "x-original-exchange": headers.get("x-original-exchange") or self.exchange_name,
            "x-last-error": error_message[:500],
        }
        msg = aio_pika.Message(
            body=body,
            content_type="application/json",
            correlation_id=trace_id,
            delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
            headers=retry_headers,
        )
        await self.channel.default_exchange.publish(msg, routing_key=retry_queue_name)

    async def _publish_to_dlq(
        self,
        body: bytes,
        headers: Dict[str, Any],
        routing_key: str,
        retry_count: int,
        error_message: str,
        non_retryable: bool,
        trace_id: str,
    ) -> None:
        dlq_headers = {
            **headers,
            "x-trace-id": trace_id,
            "x-retry-count": retry_count,
            "x-original-routing-key": routing_key,
            "x-original-exchange": headers.get("x-original-exchange") or self.exchange_name,
            "x-failed-queue": self.queue_name,
            "x-failed-at": datetime.now(timezone.utc).isoformat(),
            "x-error-message": error_message[:500],
            "x-non-retryable": non_retryable,
        }
        msg = aio_pika.Message(
            body=body,
            content_type="application/json",
            correlation_id=trace_id,
            delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
            headers=dlq_headers,
        )
        await self.dlx_exchange.publish(msg, routing_key=routing_key or self.queue_name)

    async def handle_message(self, message: AbstractIncomingMessage) -> None:
        async with message.process(requeue=False):
            headers = dict(getattr(message, "headers", None) or {})
            routing_key = str(headers.get("x-original-routing-key") or message.routing_key or "")
            retry_count = int(headers.get("x-retry-count", 0) or 0)
            trace_id = str(
                headers.get("x-trace-id")
                or headers.get("x-correlation-id")
                or getattr(message, "correlation_id", None)
                or uuid.uuid4()
            )

            try:
                payload = json.loads(message.body.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                logger.error("Malformed RabbitMQ message (trace_id=%s): %s", trace_id, exc)
                if self.dlx_exchange is not None:
                    await self._publish_to_dlq(
                        message.body, headers, routing_key, retry_count, str(exc), True, trace_id
                    )
                return

            if isinstance(payload, dict) and isinstance(payload.get("traceId"), str) and payload["traceId"].strip():
                trace_id = payload["traceId"].strip()

            job_data = payload.get("data", payload) if isinstance(payload, dict) else {}
            job_id = str(job_data.get("jobId") or job_data.get("id") or "") if isinstance(job_data, dict) else ""

            if not job_id:
                logger.warning(
                    "Skipping message without jobId (routing_key=%s trace_id=%s)", routing_key, trace_id
                )
                if self.dlx_exchange is not None:
                    await self._publish_to_dlq(
                        message.body, headers, routing_key, retry_count, "Missing jobId", True, trace_id
                    )
                return

            if routing_key not in JOB_EVENTS:
                return

            try:
                await asyncio.to_thread(self.job_catalog.sync, [job_id])
                logger.info("Synced job %s with Qdrant (event=%s trace_id=%s)", job_id, routing_key, trace_id)
            except Exception as exc:
                error_message = str(exc)
                if self.channel is not None and retry_count < self.max_retry_count:
                    next_retry = retry_count + 1
                    retry_queue_name, delay_ms = self.retry_tiers[retry_count]
                    logger.warning(
                        "Job sync failed for %s (trace_id=%s err=%s). Retrying %d/%d in %dms via %s",
                        job_id,
                        trace_id,
                        error_message,
                        next_retry,
                        self.max_retry_count,
                        delay_ms,
                        retry_queue_name,
                    )
                    await self._publish_to_retry(
                        message.body,
                        headers,
                        routing_key,
                        next_retry,
                        retry_queue_name,
                        error_message,
                        trace_id,
                    )
                    return

                logger.error(
                    "Job sync failed permanently for %s after %d retries (trace_id=%s): %s. Routing to DLQ %s",
                    job_id,
                    retry_count,
                    trace_id,
                    error_message,
                    self.dlq_name,
                )
                if self.dlx_exchange is not None:
                    await self._publish_to_dlq(
                        message.body, headers, routing_key, retry_count, error_message, False, trace_id
                    )
                    return
                raise

    async def _reopen_channel_and_exchanges(self):
        self.channel = await self.connection.channel()
        await self.channel.set_qos(prefetch_count=10)
        self.dlx_exchange = await self.channel.declare_exchange(
            self.dlx_exchange_name,
            aio_pika.ExchangeType.TOPIC,
            durable=True,
        )
        exchange = await self.channel.declare_exchange(
            self.exchange_name,
            aio_pika.ExchangeType.TOPIC,
            durable=True,
        )
        return exchange

    async def _declare_queue_safe(
        self,
        name: str,
        *,
        durable: bool = True,
        arguments: Optional[Dict[str, Any]] = None,
    ):
        try:
            return await self.channel.declare_queue(
                name,
                durable=durable,
                arguments=arguments,
            ), None
        except ChannelPreconditionFailed as exc:
            logger.warning(
                "Queue %s has incompatible arguments (%s). Recreating queue with updated arguments...",
                name,
                exc,
            )
            exchange = await self._reopen_channel_and_exchanges()
            existing = await self.channel.get_queue(name, ensure=False)
            await existing.delete(if_unused=False, if_empty=False)
            queue = await self.channel.declare_queue(
                name,
                durable=durable,
                arguments=arguments,
            )
            return queue, exchange

    async def start(self) -> None:
        while not self._stop_event.is_set():
            try:
                self.connection = await aio_pika.connect_robust(self.rabbitmq_url)
                exchange = await self._reopen_channel_and_exchanges()

                dlq, refreshed = await self._declare_queue_safe(self.dlq_name, durable=True)
                if refreshed is not None:
                    exchange = refreshed
                await dlq.bind(self.dlx_exchange, routing_key="#")

                for tier_queue, tier_ttl in self.retry_tiers:
                    _, refreshed = await self._declare_queue_safe(
                        tier_queue,
                        durable=True,
                        arguments={
                            "x-message-ttl": tier_ttl,
                            "x-dead-letter-exchange": "",
                            "x-dead-letter-routing-key": self.queue_name,
                        },
                    )
                    if refreshed is not None:
                        exchange = refreshed

                queue, refreshed = await self._declare_queue_safe(
                    self.queue_name,
                    durable=True,
                    arguments={"x-dead-letter-exchange": self.dlx_exchange_name},
                )
                if refreshed is not None:
                    exchange = refreshed

                for key in JOB_EVENTS:
                    await queue.bind(exchange, routing_key=key)

                await queue.consume(self.handle_message)
                retry_summary = ", ".join(f"{name}({ttl}ms)" for name, ttl in self.retry_tiers)
                logger.info(
                    "RabbitMQ consumer started on exchange=%s queue=%s (retry_tiers=[%s] dlq=%s)",
                    self.exchange_name,
                    self.queue_name,
                    retry_summary,
                    self.dlq_name,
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
