#!/usr/bin/env bash
# Used by scripts running on the Linux deployment host.
services=(gateway auth-service user-service company-service job-service application-service notification-service recommend-service frontend admin)
databases=(auth user company job application notification)
state_dir=${JOBLORIA_STATE_DIR:-/srv/jobloria/staging}
project=${JOBLORIA_PROJECT:-jobloria-staging}

init_state() {
  umask 077
  mkdir -p "$state_dir/releases" "$state_dir/logs" || return
  if [[ ! -f $state_dir/host.env || ! -r $state_dir/host.env ]]; then
    printf 'Deployment configuration is missing or unreadable: %s/host.env\n' "$state_dir" >&2
    return 1
  fi
}

lock_release() {
  exec 9>"$state_dir/deployment.lock"
  flock -w 120 9
}

validate_release() {
  local release=$1 service key ref version digest
  version=$(basename "$release")
  [[ $version =~ ^[0-9a-f]{40}-[0-9]+-[0-9]+$ ]] || return 1
  [[ $(cat "$release/commit") == "${version%%-*}" ]] || return 1
  [[ $(wc -l < "$release/images.env") -eq ${#services[@]} ]] || return 1
  for service in "${services[@]}"; do
    key=${service^^}
    key=${key//-/_}_IMAGE
    ref=$(grep -E "^$key=" "$release/images.env") || return 1
    digest=${ref##*@sha256:}
    [[ $digest =~ ^[0-9a-f]{64}$ ]] || return 1
    [[ $ref == "$key=ghcr.io/doanquantuan/job-search-support-website/$service@sha256:$digest" ]] || return 1
  done
  # Compose interpolation prioritizes exported variables. Refuse host overrides.
  if grep -Eq '^[[:space:]]*([A-Z_]+_IMAGE|COMPOSE_[A-Z_]+)=' "$state_dir/host.env"; then
    echo 'Unexpected image or Compose override in host.env' >&2
    return 1
  fi
  compose "$release" config --quiet
}

compose() {
  local release=$1
  shift
  env -i HOME="$HOME" PATH="$PATH" \
    docker compose --project-name "$project" --project-directory "$release" \
    --env-file "$state_dir/host.env" --env-file "$release/images.env" \
    -f "$release/docker-compose.staging.yml" "$@"
}

pull_release() {
  local release=$1 commit ref revision
  commit=$(cat "$release/commit") || return
  compose "$release" pull || return
  while IFS='=' read -r _ ref; do
    revision=$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$ref") || return
    if [[ $revision != "$commit" ]]; then
      echo "OCI revision label does not match $commit for $ref" >&2
      return 1
    fi
  done <"$release/images.env"
}

active_release() {
  jq -er --arg key "$1" '.[$key] | select(type == "string")' "$state_dir/active.json"
}

record_active() {
  jq -n --arg current "$1" --arg previous "$2" --arg time "$(date -u +%FT%TZ)" \
    '{current:$current, previous:$previous, verified_at:$time}' >"$state_dir/.active.next"
  mv -f "$state_dir/.active.next" "$state_dir/active.json"
}

evidence() {
  local release=$1 event=$2
  printf '%s %s %s\n' "$(date -u +%FT%TZ)" "$event" "$(basename "$release")"
  cat "$release/images.env"
  compose "$release" ps --format json
}

verify_release() {
  local release=$1
  bash "$release/scripts/healthcheck.sh" "$release" || return
  smoke_from_env "$release"
}

smoke_from_env() {
  local release=$1
  # Resolve only the selected non-secret settings through Compose interpolation.
  local settings frontend_port admin_port client admin
  settings=$(compose "$release" config --format json | jq -er '
    .services as $services | $services.gateway.environment as $gateway |
    [$services.frontend.ports[0].published, $services.admin.ports[0].published,
      (($gateway.STAGING_FRONTEND_URL | select(. != null and . != "")) // $gateway.CLIENT_URL),
      (($gateway.STAGING_ADMIN_URL | select(. != null and . != "")) // $gateway.ADMIN_URL)] | @tsv') || return
  IFS=$'\t' read -r frontend_port admin_port client admin <<<"$settings"
  bash "$release/scripts/smoke.sh" "http://127.0.0.1:$frontend_port" "http://127.0.0.1:$admin_port" || return
  if [[ $project == jobloria-staging || ${JOBLORIA_LOCAL_ONLY:-0} != 1 ]]; then
    if [[ $client != https://* || $admin != https://* ]]; then
      echo 'Set the public HTTPS origins in STAGING_FRONTEND_URL and STAGING_ADMIN_URL.' >&2
      return 1
    fi
    bash "$release/scripts/smoke.sh" "$client" "$admin"
  fi
}

restore_release() {
  local release=$1
  validate_release "$release" &&
    pull_release "$release" &&
    compose "$release" up -d --no-build --wait --wait-timeout 300 --remove-orphans &&
    verify_release "$release"
}
