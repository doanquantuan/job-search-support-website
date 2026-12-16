#!/usr/bin/env bash
set -Eeuo pipefail
source "$(dirname "$0")/release-common.sh"

bundle=$(realpath "${1:?Provide the extracted CI release directory}")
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
  stable=$(active_release current)
  [[ $stable =~ ^[0-9a-f]{40}-[0-9]+-[0-9]+$ ]]
  validate_release "$state_dir/releases/$stable"
elif [[ -n $(compose "$release" ps -q) ]]; then
  echo 'Existing unmanaged deployment. Follow the initial adoption procedure.' >&2
  exit 1
fi

phase=preflight
recover() {
  local code=$?
  trap - EXIT HUP INT TERM
  (( code == 0 )) && return
  printf '%s release=%s phase=%s exit=%s\n' "$(date -u +%FT%TZ)" "$(basename "$release")" "$phase" "$code" >&2
  if [[ -f $state_dir/pending && -n $stable ]]; then
    if restore_release "$state_dir/releases/$stable" &&
       evidence "$state_dir/releases/$stable" rollback-verified; then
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
trap recover EXIT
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
