import errorHandler from './error.middleware.js';
import { NotFoundError } from '../utils/errors.util.js';

const localOrigins = ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173'];

export function serviceCorsOrigin(config) {
  const allowedOrigins = config.CORS_ORIGIN
    ? config.CORS_ORIGIN.split(',').map((origin) => origin.trim())
    : localOrigins;

  return (origin, callback) => {
    if (
      !origin ||
      allowedOrigins.includes('*') ||
      allowedOrigins.includes(origin) ||
      config.NODE_ENV === 'development' ||
      process.env.NODE_ENV === 'development'
    ) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} bị chặn bởi CORS`));
  };
}

export function mountServiceRoutes(app, service, routes) {
  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'healthy',
      service,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/v1', routes);
  app.use((req, res, next) => {
    next(new NotFoundError(`Không tìm thấy tuyến đường (route): ${req.originalUrl}`));
  });
  app.use(errorHandler);
}
