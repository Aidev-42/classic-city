#!/bin/sh
# A fresh volume belongs to root. Hand it to the "node" user, then run the game without any special rights.
set -e
dir="${RAILWAY_VOLUME_MOUNT_PATH:-$DATA_DIR}"
if [ "$(id -u)" = "0" ]; then
  mkdir -p "$dir"
  chown -R node:node "$dir"
  exec setpriv --reuid=node --regid=node --init-groups "$@"
fi
exec "$@"
