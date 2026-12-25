import { createProxyMiddleware } from 'http-proxy-middleware';
import config from '../config/env.config.js';

const createServiceProxy = (targetUrl, serviceName, pathFilter, extraOptions = {}) => {
  return createProxyMiddleware({
    target: targetUrl,
    changeOrigin: true,
    xfwd: true,
    pathFilter,
    ...extraOptions,
    on: {
      proxyReq: (proxyReq, req, res) => {
        // Xóa Origin header trước khi chuyển tiếp vào microservice nội bộ
        // Gateway đã toàn quyền xác thực CORS tập trung, tránh để microservice chặn nhầm
        if (!proxyReq.headersSent && !proxyReq.destroyed) {
          proxyReq.removeHeader('origin');
          if (req?.traceId) {
            proxyReq.setHeader('x-trace-id', req.traceId);
          }
        }
        // Tránh unhandled 'error' event trên response socket khi client đóng kết nối đột ngột
        if (res && typeof res.listenerCount === 'function' && res.listenerCount('error') === 0) {
          res.on('error', () => {});
        }
      },
      proxyRes: (proxyRes) => {
        if (proxyRes && typeof proxyRes.listenerCount === 'function' && proxyRes.listenerCount('error') === 0) {
          proxyRes.on('error', () => {});
        }
        // Xóa các header CORS trả về từ microservice để Gateway toàn quyền kiểm soát CORS tập trung,
        // tránh lỗi trùng lặp hoặc trả về wildcard '*' khi có credentials
        delete proxyRes.headers['access-control-allow-origin'];
        delete proxyRes.headers['access-control-allow-credentials'];
        delete proxyRes.headers['access-control-allow-methods'];
        delete proxyRes.headers['access-control-allow-headers'];
      },
      econnreset: () => {
        // Bỏ qua khi client chủ động hủy request giữa chừng (AbortController / chuyển trang)
      },
      error: (err, req, res) => {
        if (err?.code === 'ECONNRESET' || err?.code === 'ECONNABORTED') {
          return;
        }
        console.error(`[Gateway Proxy Error] Không thể kết nối đến ${serviceName} (${targetUrl}):`, err.message);
        if (
          res &&
          typeof res.status === 'function' &&
          !res.headersSent &&
          !res.writableEnded &&
          !res.destroyed
        ) {
          try {
            res.status(503).json({
              status: 'error',
              message: `Dịch vụ ${serviceName} tạm thời không khả dụng. Vui lòng thử lại sau.`,
            });
          } catch {
            // Bỏ qua nếu socket phản hồi đã đóng trước khi ghi xong
          }
        }
      },
    },
  });
};

export const setupProxies = (app) => {
  app.use(/^\/api\/v1\/(?:job-seekers|applications)\/internal(?=\/|$)/i, (_req, res) => {
    res.status(404).json({ status: 'fail', message: 'Không tìm thấy API' });
  });

  // 1. Auth Service (/api/v1/auth/**)
  app.use(
    createServiceProxy(config.services.auth, 'Auth Service', '/api/v1/auth')
  );

  // 2. User Service (/api/v1/users, /api/v1/job-seekers, /api/v1/recruiters, /api/v1/admin)
  const userEndpoints = [
    '/api/v1/users',
    '/api/v1/job-seekers',
    '/api/v1/recruiters',
    '/api/v1/admin',
  ];
  userEndpoints.forEach((path) => {
    app.use(createServiceProxy(config.services.user, 'User Service', path));
  });

  // 3. Company Service (/api/v1/companies) — chặn không phơi /internal/* ra Gateway công khai
  app.use(
    createServiceProxy(
      config.services.company,
      'Company Service',
      (pathname) => /^\/api\/v1\/companies(?:\/|$)/.test(pathname)
        && !/^\/api\/v1\/companies\/internal(?:\/|$)/i.test(pathname),
      {
        proxyTimeout: 120000,
        timeout: 120000,
      }
    )
  );

  // 4. Job Service (/api/v1/jobs, /api/v1/occupations, /api/v1/specializations, /api/v1/saved-jobs, /api/v1/job-reports)
  const jobEndpoints = [
    (pathname) => /^\/api\/v1\/jobs(?:\/|$)/.test(pathname)
      && !/^\/api\/v1\/jobs\/internal(?:\/|$)/i.test(pathname),
    '/api/v1/occupations',
    '/api/v1/specializations',
    '/api/v1/saved-jobs',
    '/api/v1/job-reports',
  ];
  jobEndpoints.forEach((path) => {
    app.use(createServiceProxy(config.services.job, 'Job Service', path));
  });

  // 5. Application Service (/api/v1/applications)
  app.use(
    createServiceProxy(config.services.application, 'Application Service', '/api/v1/applications')
  );

  // 6. Notification Service (/api/v1/notifications)
  app.use(
    createServiceProxy(config.services.notification, 'Notification Service', '/api/v1/notifications')
  );

  app.use(
    createServiceProxy(config.services.recommend, 'Recommend Service', [
      '/api/v1/recommendations/match',
      '/api/v1/recommendations/upload',
    ], { proxyTimeout: 60000, timeout: 60000 })
  );

};

export default setupProxies;
