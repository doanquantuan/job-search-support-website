# Vận hành RabbitMQ: DLQ Monitoring, Alerting & Distributed Tracing

## 1. Distributed Tracing (`x-trace-id`)
- **API Gateway (`gateway/src/app.js`, `proxy.routes.js`):** Tự động đọc header `x-trace-id` (hoặc `x-correlation-id`) từ client hoặc sinh UUID mới, đính kèm lên response và chuyển tiếp sang mọi microservice nội bộ.
- **Microservices (`shared/utils/trace.util.js`):** `traceMiddleware` lưu `traceId` vào `AsyncLocalStorage`, tự động gắn vào:
  - Header HTTP nội bộ (`getInternalServiceHeaders()`).
  - Message RabbitMQ (`shared/rabbitmq/publisher.js`: `properties.headers['x-trace-id']`, `properties.correlationId`, và trường `traceId` trong payload).
  - Consumer xử lý, các tầng retry (`<queue>.retry.1..3`) và Dead Letter Queue (`*.dlq`) trên cả Node.js (`shared/rabbitmq/consumer.js`) và Python (`services/recommend-service/app/messaging/rabbitmq_consumer.py`).

## 2. Giám sát & Cảnh báo DLQ (`scripts/monitor-dlq.mjs`)
- Kiểm tra nhanh toàn bộ `*.dlq`:
  ```bash
  npm run rabbitmq:dlq:monitor
  ```
- Xuất metric chuẩn Prometheus (dùng cho node_exporter textfile collector hoặc scrape cron):
  ```bash
  npm run rabbitmq:dlq:monitor -- --prometheus
  ```
- Chạy kiểm tra tự động trong cron/CI kèm cảnh báo Slack/Discord Webhook và mã thoát lỗi `2` khi có message trong DLQ:
  ```bash
  DLQ_ALERT_WEBHOOK_URL="https://hooks.slack.com/services/..." \
  RABBITMQ_MANAGEMENT_URL="http://127.0.0.1:15672" \
  npm run rabbitmq:dlq:monitor -- --fail-on-messages
  ```

## 3. Kiểm tra & Replay message từ DLQ (`scripts/replay-dlq.mjs`)
- Xem danh sách số lượng message tồn đọng trong DLQ:
  ```bash
  npm run rabbitmq:dlq:list
  ```
- Xem trước nguyên nhân lỗi (`x-error-message`, `x-trace-id`) mà chưa đẩy lại:
  ```bash
  npm run rabbitmq:dlq:replay -- --queue notification_service_queue --dry-run
  ```
- Đẩy lại tối đa 50 message từ DLQ về main queue sau khi đã xử lý xong nguyên nhân gốc (tự reset `x-retry-count: 0`, xóa `x-death` cũ và giữ nguyên `x-original-routing-key`):
  ```bash
  npm run rabbitmq:dlq:replay -- --queue notification_service_queue --limit 50
  ```
