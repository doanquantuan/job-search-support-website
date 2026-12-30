#!/usr/bin/env bash
set -Eeuo pipefail
source "$(dirname "$0")/release-common.sh"
release=${1:?Set the release directory}

for service in "${services[@]}" auth-worker rabbitmq redis elasticsearch qdrant; do
  id=$(compose "$release" ps -q "$service")
  if [[ -z $id ]] || [[ $(docker inspect --format '{{.State.Health.Status}}' "$id") != healthy ]]; then
    echo "Readiness failed for $service" >&2
    exit 1
  fi
done

for service in "${services[@]}" auth-worker; do
  key=${service^^}
  if [[ $service == auth-worker ]]; then key=AUTH_SERVICE; fi
  key=${key//-/_}_IMAGE
  expected=$(sed -n "s/^$key=//p" "$release/images.env")
  running=$(docker inspect --format '{{.Config.Image}}' "$(compose "$release" ps -q "$service")")
  if [[ -z $expected || $running != "$expected" ]]; then
    echo "Unexpected running image for $service" >&2
    exit 1
  fi
done

for db in "${databases[@]}"; do
  if ! compose "$release" exec -T "$db-service" node --input-type=module -e '
    import pg from "pg";
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 3000, query_timeout: 3000 });
    try { await client.connect(); await client.query("SELECT 1"); }
    finally { await client.end(); }
  ' >/dev/null 2>&1; then
    echo "Database readiness failed for $db" >&2
    exit 1
  fi
done

if ! compose "$release" exec -T job-service node --input-type=module -e '
  import client from "./src/config/elasticsearch.js";
  try { await client.ping({}, { requestTimeout: 3000, maxRetries: 0 }); }
  finally { await client.close(); }
' >/dev/null 2>&1; then
  echo 'Elasticsearch readiness failed from Job Service' >&2
  exit 1
fi

recommend_queue=$(compose "$release" config --format json |
  jq -er '.services["recommend-service"].environment.RABBITMQ_QUEUE // "recommend_service_job_queue"')

check_rabbitmq_consumers() {
  local verbose=${1:-0}
  compose "$release" exec -T rabbitmq rabbitmqctl -q list_queues name consumers messages_ready |
    awk -v verbose="$verbose" -v recommend_queue="$recommend_queue" '
      BEGIN {
        queues[recommend_queue]
        queues["notification_service_queue"]
        queues["job_service_requests_queue"]
        queues["company_service_job_requests_queue"]
      }
      ($1 in queues) && $2>0 { delete queues[$1] }
      END {
        for (queue in queues) {
          if (verbose == 1) {
            print "Missing active consumer for " queue > "/dev/stderr"
          }
          failed=1
        }
        exit failed
      }'
}

consumers_ready=0
for _ in $(seq 1 15); do
  if check_rabbitmq_consumers 0; then
    consumers_ready=1
    break
  fi
  sleep 3
done

if (( consumers_ready != 1 )); then
  check_rabbitmq_consumers 1
  exit 1
fi
printf 'Container, PostgreSQL and RabbitMQ consumer readiness verified.\n'
