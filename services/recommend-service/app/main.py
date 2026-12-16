import asyncio
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI
from redis import Redis

from app.api.recommendation import router as recommendation_router
from app.core.config import settings
from app.messaging.rabbitmq_consumer import JobRabbitMQConsumer
from app.models.bi_encoder import BiEncoder
from app.models.cross_encoder import CrossEncoderModel
from app.repositories.qdrant_repository import QdrantRepository
from app.services.candidate_matching import CandidateMatching
from app.services.job_catalog import JobCatalog
from app.services.recommendation_service import RecommendationService
from app.services.reranking_service import RerankingService
from app.services.retrieval_service import RetrievalService


@asynccontextmanager
async def lifespan(app: FastAPI):
    bi_encoder = BiEncoder(settings.BI_ENCODER_PATH, revision=settings.BI_ENCODER_REVISION or None)
    cross_encoder = CrossEncoderModel(settings.CROSS_ENCODER_PATH, revision=settings.CROSS_ENCODER_REVISION or None)

    qdrant = QdrantRepository(
        url=settings.QDRANT_URL,
        api_key=settings.QDRANT_API_KEY,
        collection=settings.QDRANT_COLLECTION,
    )
    qdrant.ensure_collection(bi_encoder.model.get_sentence_embedding_dimension())

    retrieval_service = RetrievalService(
        bi_encoder=bi_encoder,
        qdrant_repository=qdrant,
    )
    reranking_service = RerankingService(
        cross_encoder=cross_encoder,
    )
    app.state.recommendation_service = RecommendationService(
        retrieval_service=retrieval_service,
        reranking_service=reranking_service,
    )

    cache = Redis.from_url(settings.REDIS_URL, socket_timeout=0.5, socket_connect_timeout=0.5) if settings.REDIS_URL else None
    with httpx.Client(timeout=8, trust_env=False) as client:
        catalog = JobCatalog(client, bi_encoder, qdrant)
        app.state.candidate_matching = CandidateMatching(client, app.state.recommendation_service, catalog, cache)
        consumer = JobRabbitMQConsumer(
            rabbitmq_url=settings.RABBITMQ_URL,
            exchange_name=settings.RABBITMQ_EXCHANGE,
            queue_name=settings.RABBITMQ_QUEUE,
            job_catalog=catalog,
        )
        tasks = [asyncio.create_task(consumer.start()), asyncio.create_task(catalog.refresh_periodically())]
        try:
            yield
        finally:
            await consumer.stop()
            for task in tasks:
                task.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)
            if cache is not None:
                cache.close()


app = FastAPI(title=settings.APP_NAME, lifespan=lifespan)
app.include_router(recommendation_router)
