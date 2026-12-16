#!/usr/bin/env bash
set -Eeuo pipefail
source "$(dirname "$0")/release-common.sh"
init_state
lock_release

current=$(active_release current)
if [[ -f $state_dir/pending ]]; then
  target=$current
else
  target=$(active_release previous)
fi
[[ $target =~ ^[0-9a-f]{40}-[0-9]+-[0-9]+$ ]]
release="$state_dir/releases/$target"
validate_release "$release"
exec > >(tee -a "$state_dir/logs/rollback-$(date -u +%Y%m%dT%H%M%S).log") 2>&1
recovering=0
[[ ! -f $state_dir/pending ]] || recovering=1
printf '%s\n' "$target" >"$state_dir/pending"
restore_release "$release"
evidence "$release" manual-rollback-verified
if [[ $recovering == 0 ]]; then
  record_active "$target" "$current"
  rm "$state_dir/pending"
fi
