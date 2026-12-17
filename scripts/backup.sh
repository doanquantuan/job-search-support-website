#!/usr/bin/env bash
set -Eeuo pipefail
source "$(dirname "$0")/release-common.sh"
release=${1:?Set the release directory}
backup_root="$state_dir/backups"
umask 077
mkdir -p "$backup_root"
temp=$(mktemp -d "$backup_root/.dump.XXXXXX")
trap 'rm -rf -- "$temp"' EXIT

for db in "${databases[@]}"; do
  # Decode the Prisma TCP URI into libpq variables. PGDATABASE alone does not expand a URI.
  if ! compose "$release" config --format json |
    jq -er --arg svc "$db-service" '.services[$svc].environment.DATABASE_URL' |
    python3 -c '
import os
import subprocess
import sys
from urllib.parse import parse_qsl, unquote, urlsplit

uri = urlsplit(sys.stdin.read().strip())
if uri.scheme not in {"postgres", "postgresql"} or not (uri.hostname and uri.username and uri.path[1:]):
    raise ValueError("Expected a PostgreSQL TCP connection URI")
env = {key: value for key, value in os.environ.items() if not key.startswith("PG")}
env.update(
    PGHOST="127.0.0.1" if uri.hostname == "host.docker.internal" else uri.hostname,
    PGPORT=str(uri.port or 5432),
    PGDATABASE=unquote(uri.path[1:]),
    PGUSER=unquote(uri.username),
    PGPASSWORD=unquote(uri.password or ""),
)
options = {
    "sslmode": "PGSSLMODE",
    "sslrootcert": "PGSSLROOTCERT",
    "sslcert": "PGSSLCERT",
    "sslkey": "PGSSLKEY",
    "connect_timeout": "PGCONNECT_TIMEOUT",
    "application_name": "PGAPPNAME",
    "target_session_attrs": "PGTARGETSESSIONATTRS",
    "options": "PGOPTIONS",
}
env.update({options[key]: value for key, value in parse_qsl(uri.query) if key in options})
env.setdefault("PGCONNECT_TIMEOUT", "10")
subprocess.run(
    ["pg_dump", "--no-password", "--format=custom", "--file", sys.argv[1]],
    env=env, stderr=subprocess.DEVNULL, check=True,
)
' "$temp/$db.dump" 2>/dev/null; then
    echo "PostgreSQL backup failed for $db. Check host connectivity and pg_dump compatibility." >&2
    exit 1
  fi
  pg_restore --list "$temp/$db.dump" >/dev/null
done
(cd "$temp"; sha256sum ./*.dump >SHA256SUMS)
mv -T "$temp" "$backup_root/$(basename "$release")-$(date -u +%Y%m%dT%H%M%S)"
echo 'Six PostgreSQL dumps created and catalog checked.'
