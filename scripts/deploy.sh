#!/usr/bin/env bash
set -Eeuo pipefail
source "$(dirname "$0")/release-common.sh"

bundle=$(realpath "${1:?Provide the extracted CI release directory}")
shift
legacy_paths=()
if (( $# != 0 )); then
  if [[ $# != 3 || $1 != --adopt-existing ]]; then
    echo 'Usage: deploy.sh RELEASE [--adopt-existing LEGACY_COMPOSE LEGACY_ENV]' >&2
    exit 1
  fi
  legacy_paths=("$2" "$3")
fi
version=$(basename "$bundle")
[[ $version =~ ^[0-9a-f]{40}-[0-9]+-[0-9]+$ ]]
publish_dir="$state_dir/releases/$version"
init_state
log=$(mktemp "$state_dir/logs/$version-$(date -u +%Y%m%dT%H%M%S)-XXXXXX.log")
exec > >(tee -a "$log") 2>&1
lock_release
if [[ -e $state_dir/pending ]]; then
  echo 'Recovery is required. See pending and host deployment logs.' >&2
  exit 1
fi

adoption_request="$state_dir/initial-adoption"
if (( ${#legacy_paths[@]} == 0 )) && [[ ! -f $state_dir/active.json && -f $adoption_request ]]; then
  mapfile -t legacy_paths < "$adoption_request"
  if [[ ${#legacy_paths[@]} != 2 || ${legacy_paths[0]} != /* || ${legacy_paths[1]} != /* ]]; then
    echo 'Initial adoption requires the absolute paths to the legacy Compose file and environment file.' >&2
    exit 1
  fi
fi
legacy=()
if (( ${#legacy_paths[@]} != 0 )); then
  legacy_config=$(realpath -e "${legacy_paths[0]}")
  legacy_env=$(realpath -e "${legacy_paths[1]}")
  legacy=(env -i HOME="$HOME" PATH="$PATH" docker compose --project-name "$project"
    --project-directory "$(dirname "$legacy_config")" --env-file "$legacy_env" -f "$legacy_config")
fi

validate_release "$bundle"
if [[ -d $publish_dir ]]; then
  diff -qr "$bundle" "$publish_dir"
else
  install_dir=$(mktemp -d "$state_dir/releases/.incoming.XXXXXX")
  cp -a "$bundle/." "$install_dir/"
  mv -T "$install_dir" "$publish_dir"
fi
release=$publish_dir

stable=
if [[ -f $state_dir/active.json ]]; then
  if (( ${#legacy[@]} != 0 )); then
    echo 'An active release is already registered for this project.' >&2
    exit 1
  fi
  stable=$(active_release current)
  [[ $stable =~ ^[0-9a-f]{40}-[0-9]+-[0-9]+$ ]]
  validate_release "$state_dir/releases/$stable"
else
  running=$(compose "$release" ps -q)
  if (( ${#legacy[@]} != 0 )); then
    # Confirm that the rollback configuration uses the images of the running stack.
    legacy_services=$("${legacy[@]}" config --format json | jq -er '
      .services | to_entries[] | [.key, .value.image] | @tsv')
    while IFS=$'\t' read -r service image; do
      id=$("${legacy[@]}" ps -q "$service")
      [[ -n $id ]] || { echo "Legacy service is unavailable: $service" >&2; exit 1; }
      config=$(docker inspect --format '{{index .Config.Labels "com.docker.compose.project.config_files"}}' "$id")
      expected=$(docker image inspect --format '{{.Id}}' "$image")
      actual=$(docker inspect --format '{{.Image}}' "$id")
      if [[ $config != "$legacy_config" || $expected != "$actual" ]]; then
        echo "Legacy configuration differs from the running service: $service" >&2
        exit 1
      fi
    done <<<"$legacy_services"
    smoke_from_env "$release"
  elif [[ -n $running ]]; then
    echo 'Existing unmanaged deployment. Run the initial adoption on the staging host.' >&2
    exit 1
  fi
fi

phase=preflight
recover() {
  local code=${1:-$?}
  trap - EXIT HUP INT TERM
  (( code == 0 )) && return
  printf '%s release=%s phase=%s exit=%s\n' "$(date -u +%FT%TZ)" "$(basename "$release")" "$phase" "$code" >&2
  if [[ -f $state_dir/pending ]]; then
    recovered=0
    if [[ -n $stable ]]; then
      if restore_release "$state_dir/releases/$stable" &&
         evidence "$state_dir/releases/$stable" rollback-verified; then
        recovered=1
      fi
    elif (( ${#legacy[@]} != 0 )); then
      if "${legacy[@]}" up -d --no-build --pull never --wait --wait-timeout 300 && smoke_from_env "$release"; then
        echo 'Legacy staging stack restored and verified.' >&2
        recovered=1
      fi
    fi
    if (( recovered == 1 )); then
      # Failed migrations need an operator check of the schema and migration ledger.
      if [[ $phase != migration ]]; then
        rm -f "$state_dir/pending"
      fi
    else
      echo 'Rollback failed. Pending state retained for operator recovery.' >&2
    fi
  fi
  exit "$code"
}
trap 'recover $?' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

pull_release "$release"
phase=migration-preflight
bash "$release/scripts/check-migrations.sh" "$release"
phase=backup
bash "$release/scripts/backup.sh" "$release"
printf '%s\n' "$(basename "$release")" >"$state_dir/pending"
phase=migration
for db in "${databases[@]}"; do
  printf 'Applying committed migrations for %s\n' "$db"
  if ! compose "$release" run --rm --no-deps -T "$db-service" \
    ./node_modules/.bin/prisma migrate deploy >/dev/null 2>&1; then
    echo "Prisma migrate deploy failed for $db. Inspect its migration status on the host." >&2
    exit 1
  fi
done
phase=start
compose "$release" up -d --no-build --wait --wait-timeout 300 --remove-orphans
phase=verification
verify_release "$release"
evidence "$release" deployment-verified
if [[ $stable == "$(basename "$release")" ]]; then
  stable=$(active_release previous)
fi
record_active "$(basename "$release")" "$stable"
# The active pointer is committed atomically. A failed cleanup leaves the host locked for review.
trap - EXIT
rm "$state_dir/pending"
if (( ${#legacy[@]} != 0 )); then
  rm -f "$adoption_request"
fi
