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

export const parseCorsOrigins = (rawOrigin = config.CORS_ORIGIN) =>
  String(rawOrigin || '*')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

export const createCorsOriginValidator = () => (origin, callback) => {
  if (!origin) return callback(null, true);
  const allowedOrigins = parseCorsOrigins(config.CORS_ORIGIN);
  if (
    allowedOrigins.includes('*') ||
    allowedOrigins.includes(origin) ||
    config.NODE_ENV === 'development' ||
    process.env.NODE_ENV === 'development'
  ) {
    return callback(null, true);
  }
  return callback(new Error(`Origin ${origin} bị chặn bởi CORS`));
};

export default config;
