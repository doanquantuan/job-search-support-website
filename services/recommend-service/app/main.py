import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI

from app.api.recommendation import router as recommendation_router
from app.core.config import settings
from app.messaging.rabbitmq_consumer import JobRabbitMQConsumer
from app.models.bi_encoder import BiEncoder
from app.models.cross_encoder import CrossEncoderModel
from app.repositories.qdrant_repository import QdrantRepository
from app.services.recommendation_service import RecommendationService
from app.services.reranking_service import RerankingService
from app.services.retrieval_service import RetrievalService


@asynccontextmanager
async def lifespan(app: FastAPI):
    bi_encoder = BiEncoder(settings.BI_ENCODER_PATH)
    cross_encoder = CrossEncoderModel(settings.CROSS_ENCODER_PATH)

    qdrant = QdrantRepository(
        url=settings.QDRANT_URL,
        api_key=settings.QDRANT_API_KEY,
        collection=settings.QDRANT_COLLECTION,
    )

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

    consumer = JobRabbitMQConsumer(
        rabbitmq_url=settings.RABBITMQ_URL,
        exchange_name=settings.RABBITMQ_EXCHANGE,
        queue_name=settings.RABBITMQ_QUEUE,
        bi_encoder=bi_encoder,
        qdrant_repository=qdrant,
    )
    consumer_task = asyncio.create_task(consumer.start())

    yield

    await consumer.stop()
    consumer_task.cancel()


app = FastAPI(title=settings.APP_NAME, lifespan=lifespan)
app.include_router(recommendation_router)
