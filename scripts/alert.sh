#!/usr/bin/env bash
set -Eeuo pipefail
message=${1:?Provide an alert message}
endpoint=${DISCORD_WEBHOOK_URL:?Set DISCORD_WEBHOOK_URL}
[[ $endpoint =~ ^https://discord\.com/api/webhooks/[0-9]+/[A-Za-z0-9_-]+$ ]]
umask 077
receipt=$(mktemp)
trap 'rm -f "$receipt"' EXIT
# Pass the URL through stdin so it is absent from the process command line.
status=$(printf 'url = "%s?wait=true"\n' "$endpoint" |
  curl -q --config - --silent --max-time 12 --output "$receipt" --write-out '%{http_code}' \
    --json "$(jq -nc --arg content "$message" '{content:$content,allowed_mentions:{parse:[]}}')")
[[ $status == 2?? ]] || { echo "Discord returned HTTP $status" >&2; exit 1; }
message_id=$(jq -er '.id | select(type == "string" and test("^[0-9]+$"))' "$receipt")
printf 'Discord message ID %s (HTTP %s).\n' "$message_id" "$status"
