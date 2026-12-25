import dotenv from 'dotenv';
dotenv.config({ quiet: true });

const config = {
  PORT: process.env.PORT || 5007,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.NODE_ENV === 'test' && process.env.DATABASE_URL_TEST
    ? process.env.DATABASE_URL_TEST
    : process.env.DATABASE_URL,
  JWT: {
    ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  },
  INTERNAL_SERVICE_KEY: process.env.INTERNAL_SERVICE_KEY,
  RABBITMQ: {
    URL: process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672',
    EXCHANGE: process.env.RABBITMQ_EXCHANGE || 'job_search_topic_exchange',
    DLX_EXCHANGE: process.env.RABBITMQ_DLX_EXCHANGE || 'job_search_dlx',
    DLQ_QUEUE: process.env.RABBITMQ_DLQ_QUEUE || 'notification_service_dlq',
    MAIN_QUEUE: process.env.RABBITMQ_MAIN_QUEUE || 'notification_service_queue',
  },
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
};

export default config;
