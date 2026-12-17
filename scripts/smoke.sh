#!/usr/bin/env bash
set -Eeuo pipefail
frontend=${1:?Set the frontend URL}
admin=${2:?Set the admin URL}

request() {
  curl --silent --show-error --fail --retry 2 --max-time 8 "$@"
}
request "$frontend/health" | jq -e '.service == "frontend" and .status == "healthy"' >/dev/null
request "$admin/health" | jq -e '.service == "admin" and .status == "healthy"' >/dev/null
request "$frontend/" | grep -i '<html' >/dev/null
request "$admin/" | grep -i '<html' >/dev/null
request "$frontend/api/v1/jobs?page=1&limit=1" | jq -e '.status == "success"' >/dev/null
request -X OPTIONS -H "Origin: $frontend" -H 'Access-Control-Request-Method: GET' \
  -D - -o /dev/null "$frontend/api/v1/jobs" | tr -d '\r' |
  grep -Fix "access-control-allow-origin: $frontend" >/dev/null
request "$frontend/socket.io/?EIO=4&transport=polling" | grep '^0{' >/dev/null
printf 'Web, Jobs API and Socket.IO smoke tests passed.\n'
