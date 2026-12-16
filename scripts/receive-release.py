#!/usr/bin/env python3
"""Receive a CI release through an SSH forced command."""
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
import tarfile
import tempfile

FILES = {
    "commit",
    "images.env",
    "docker-compose.staging.yml",
    *(f"scripts/{name}.sh" for name in ("release-common", "deploy", "rollback", "healthcheck", "smoke", "backup", "check-migrations")),
}
MAX_FILE = 128 * 1024
MAX_ARCHIVE = 256 * 1024


def receive(destination: Path) -> Path:
    archive = destination / "bundle.tgz"
    payload = sys.stdin.buffer.read(MAX_ARCHIVE + 1)
    if len(payload) > MAX_ARCHIVE:
        raise ValueError("Release archive exceeds size limit")
    archive.write_bytes(payload)

    seen = set()
    release_id = None
    with tarfile.open(archive, "r:gz") as bundle:
        for entry in bundle:
            path = PurePosixPath(entry.name)
            if not path.parts or not re.fullmatch(r"[0-9a-f]{40}-[0-9]+-[0-9]+", path.parts[0]):
                raise ValueError("Invalid release path")
            if release_id is None:
                release_id = path.parts[0]
            if release_id != path.parts[0]:
                raise ValueError("Multiple releases in archive")
            relative = PurePosixPath(*path.parts[1:]).as_posix()
            if entry.isdir() and relative in {".", "scripts"}:
                continue
            if not entry.isfile() or relative not in FILES or relative in seen or entry.size > MAX_FILE:
                raise ValueError("Unexpected archive entry")
            seen.add(relative)
            output = destination / release_id / relative
            output.parent.mkdir(parents=True, exist_ok=True)
            with bundle.extractfile(entry) as content:
                output.write_bytes(content.read())
    if seen != FILES:
        raise ValueError("Incomplete release bundle")
    return destination / release_id


def main() -> int:
    os.umask(0o077)
    with tempfile.TemporaryDirectory(prefix="jobloria-release-") as path:
        try:
            release = receive(Path(path))
        except (ValueError, tarfile.TarError, OSError):
            print("Release bundle rejected", file=sys.stderr)
            return 1
        return subprocess.run(["bash", str(release / "scripts/deploy.sh"), str(release)], check=False).returncode


if __name__ == "__main__":
    sys.exit(main())
