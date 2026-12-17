#!/usr/bin/env bash
set -Eeuo pipefail
source "$(dirname "$0")/release-common.sh"
init_state

exec 9>"$state_dir/deployment.lock"
if ! flock -sn 9; then exit 0; fi

problems=()
release_id=unknown
if [[ -f $state_dir/pending ]]; then problems+=('deployment recovery pending'); fi
if [[ -f $state_dir/active.json ]]; then
  release_id=$(active_release current)
  release="$state_dir/releases/$release_id"
  if ! bash "$release/scripts/healthcheck.sh" "$release"; then problems+=('readiness failure'); fi
  start=$(date +%s%3N)
  if ! smoke_from_env "$release"; then problems+=('public smoke failure'); fi
  elapsed=$(( $(date +%s%3N) - start ))
  if (( elapsed > ${SMOKE_MAX_MS:-8000} )); then problems+=("smoke latency ${elapsed}ms"); fi
  queues=$(compose "$release" exec -T rabbitmq rabbitmqctl -q list_queues name consumers messages_ready) ||
    problems+=('RabbitMQ queue query failed')
  if ! awk -v max="${QUEUE_MAX_READY:-1000}" '$2 ~ /^[0-9]+$/ && $3 ~ /^[0-9]+$/ && ($3>max || ($2==0 && $3>0)) { print; failed=1 } END { exit failed }' <<<"$queues"; then
    problems+=('RabbitMQ backlog or missing consumer')
  fi
else
  problems+=('no verified release recorded')
fi

ram=$(awk '/^MemTotal:/ {t=$2} /^MemAvailable:/ {a=$2} END {printf "%d", 100*(t-a)/t}' /proc/meminfo)
disk_paths=("$state_dir")
if docker_root=$(docker info --format '{{.DockerRootDir}}' 2>/dev/null) && [[ -n $docker_root ]]; then
  disk_paths+=("$docker_root")
fi
if ! disk=$(df -P "${disk_paths[@]}" | awk 'NR>1 {gsub(/%/,"",$5); if ($5>max) max=$5} END {print max+0}'); then
  problems+=('disk metrics unavailable')
  disk=0
fi
read -r _ user nice system idle iowait irq softirq steal _ </proc/stat
busy=$(( user + nice + system + irq + softirq + steal ))
total=$(( busy + idle + iowait ))
cpu=0
if [[ -f $state_dir/cpu-sample ]]; then
  read -r old_busy old_total <"$state_dir/cpu-sample"
  if (( total > old_total && busy >= old_busy )); then
    cpu=$(( 100*(busy-old_busy)/(total-old_total) ))
  fi
fi
printf '%s %s\n' "$busy" "$total" >"$state_dir/cpu-sample"
printf 'release=%s cpu=%s%% ram=%s%% disk=%s%%\n' "$release_id" "$cpu" "$ram" "$disk"
for metric in "cpu:$cpu" "ram:$ram" "disk:$disk"; do
  if (( ${metric##*:} >= ${HOST_USAGE_MAX:-90} )); then problems+=("$metric%"); fi
done
if ! docker stats --no-stream --format '{{.Name}} CPU={{.CPUPerc}} RAM={{.MemPerc}}' ; then
  problems+=('container metrics unavailable')
fi

alert_file="$state_dir/last-alert"
timestamp=$(date +%s)
last=0
if [[ -f $alert_file ]]; then read -r last <"$alert_file"; fi
if (( ${#problems[@]} )); then
  printf 'Incident: %s\n' "${problems[*]}"
  if (( timestamp - last >= 1800 )); then
    bash "$(dirname "$0")/alert.sh" "Jobloria staging $release_id: ${problems[*]}"
    printf '%s\n' "$timestamp" >"$alert_file"
  fi
  exit 1
elif (( last > 0 )); then
  bash "$(dirname "$0")/alert.sh" "Jobloria staging recovered: $release_id"
  rm "$alert_file"
fi
