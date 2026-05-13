#!/usr/bin/env sh
set -eu

ROOT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
cd "$ROOT_DIR"

if docker compose version >/dev/null 2>&1; then
  COMPOSE="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE="docker-compose"
else
  echo "Docker Compose is required but was not found." >&2
  exit 1
fi

if [ -f ".env" ]; then
  ENV_FILE=".env"
else
  ENV_FILE=".env.docker"
fi

export FARMCONNECT_ENV_FILE="$ENV_FILE"

echo "Stopping FarmConnect SA local services..."
$COMPOSE --env-file "$ENV_FILE" down
