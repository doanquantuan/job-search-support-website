from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "Recommend Service"
    APP_ENV: str = "development"
    PORT: int = 5006

    # Model paths
    BI_ENCODER_PATH: str = "tuann2k5/job-bi-encoder"
    CROSS_ENCODER_PATH: str = "tuann2k5/job-cross-encoder"

    BI_ENCODER_REVISION: Optional[str] = None
    CROSS_ENCODER_REVISION: Optional[str] = None

    # Qdrant configuration
    QDRANT_URL: str = "http://localhost:6333"
    QDRANT_API_KEY: Optional[str] = None
    QDRANT_COLLECTION: str = "job_postings"
    USER_SERVICE_URL: str = "http://localhost:5002"
    JOB_SERVICE_URL: str = "http://localhost:5003"
    INTERNAL_SERVICE_KEY: Optional[str] = None
    REDIS_URL: Optional[str] = None
    INDEX_SYNC_INTERVAL: int = 900

    # RabbitMQ configuration
    RABBITMQ_URL: str = "amqp://guest:guest@localhost:5672/"
    RABBITMQ_EXCHANGE: str = "job_exchange"
    RABBITMQ_QUEUE: str = "recommend_service_job_queue"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


settings = Settings()
