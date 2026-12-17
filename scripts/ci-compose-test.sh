#!/usr/bin/env bash
set -Eeuo pipefail
source "$(dirname "$0")/release-common.sh"
release=$(realpath "${1:?Set the release directory}")
export JOBLORIA_STATE_DIR=$(mktemp -d)
state_dir=$JOBLORIA_STATE_DIR
project="jobloria-ci-${GITHUB_RUN_ID:-$$}"
export JOBLORIA_PROJECT=$project
postgres="$project-postgres"
password=$(openssl rand -hex 24)
umask 077

cleanup() {
  local code=$?
  trap - EXIT
  if ((code)); then compose "$release" ps; fi
  if docker container inspect "$postgres" >/dev/null 2>&1; then docker rm -f "$postgres" >/dev/null; fi
  compose "$release" down -v
  rm -rf -- "$state_dir"
  exit "$code"
}

{
  printf 'RABBITMQ_USER=jobloria\n'
  for name in RABBITMQ_PASS REDIS_PASSWORD ELASTIC_PASSWORD QDRANT_API_KEY INTERNAL_SERVICE_KEY JWT_ACCESS_SECRET JWT_REFRESH_SECRET OTP_SECRET MAIL_PASSWORD; do
    printf '%s=%s\n' "$name" "$(openssl rand -hex 24)"
  done
  printf 'CLIENT_URL=http://127.0.0.1:3000\nADMIN_URL=http://127.0.0.1:3001\nMAIL_HOST=localhost\nMAIL_USER=test@example.invalid\n'
  for db in "${databases[@]}"; do
    printf '%s_DATABASE_URL=postgresql://jobloria:%s@postgres:5432/%s\n' "${db^^}" "$password" "$db"
  done
} >"$state_dir/host.env"

validate_release "$release"
trap cleanup EXIT
pull_release "$release"
compose "$release" up -d --wait --wait-timeout 150 rabbitmq redis elasticsearch qdrant
docker run -d --name "$postgres" --network "${project}_data-network" --network-alias postgres \
  -e POSTGRES_USER=jobloria -e POSTGRES_PASSWORD="$password" postgres:16-alpine >/dev/null
timeout 60 bash -c 'until docker exec "$1" pg_isready -h 127.0.0.1 -U jobloria >/dev/null 2>&1; do sleep 2; done' _ "$postgres"

for db in "${databases[@]}"; do
  docker exec "$postgres" createdb -U jobloria "$db"
done

bash "$release/scripts/check-migrations.sh" "$release"
for db in "${databases[@]}"; do
  compose "$release" run --rm --no-deps -T "$db-service" ./node_modules/.bin/prisma migrate deploy
  docker exec "$postgres" pg_dump -U jobloria --format=custom -f /tmp/restore-test.dump "$db"
  docker exec "$postgres" createdb -U jobloria "${db}_restore"
  docker exec "$postgres" pg_restore -U jobloria --exit-on-error -d "${db}_restore" /tmp/restore-test.dump
  ledger_sql='SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL'
  applied=$(docker exec "$postgres" psql -U jobloria -d "$db" -v ON_ERROR_STOP=1 -Atc "$ledger_sql")
  restored=$(docker exec "$postgres" psql -U jobloria -d "${db}_restore" -v ON_ERROR_STOP=1 -Atc "$ledger_sql")
  [[ $applied =~ ^[1-9][0-9]*$ && $restored == "$applied" ]]
  printf 'Restore verified for %s (%s migrations)\n' "$db" "$restored"
done

compose "$release" up -d --no-build --wait --wait-timeout 330
export JOBLORIA_LOCAL_ONLY=1
verify_release "$release"
evidence "$release" compose-integration-verified
