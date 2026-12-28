#!/bin/sh
set -eu

client_id=${GOOGLE_CLIENT_ID:-}
if [ -n "$client_id" ]; then
  client_name=${client_id%.apps.googleusercontent.com}
  case $client_name in ''|*[!0-9A-Za-z_-]*) client_name= ;; esac
  if [ -z "$client_name" ] || [ "$client_name" = "$client_id" ]; then
    echo 'Invalid GOOGLE_CLIENT_ID for the public frontend configuration.' >&2
    exit 1
  fi
fi
printf "window.jobloriaGoogleClientId = '%s';\n" "$client_id" > /usr/share/nginx/html/google-client-config.js
