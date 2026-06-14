#!/bin/sh
set -e

echo "[agentfiles] Applying database migrations…"
node /app/migrate.cjs

echo "[agentfiles] Starting server on ${HOSTNAME}:${PORT}…"
exec node /app/server.js
