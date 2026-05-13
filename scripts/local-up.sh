#!/usr/bin/env sh
set -eu

ROOT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required but was not found on PATH." >&2
  exit 1
fi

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

echo "Starting FarmConnect SA locally using $ENV_FILE..."
$COMPOSE --env-file "$ENV_FILE" up --build -d

echo ""
echo "FarmConnect SA is starting."
echo "API:      http://localhost:${API_PORT:-3000}/api/v1/health"
echo "Docs:     http://localhost:${API_PORT:-3000}/api/v1/docs"
echo "Metrics:  http://localhost:${API_PORT:-3000}/api/v1/metrics"
echo "Frontend: http://localhost:${FRONTEND_PORT:-5173}"
echo ""
echo "View logs with:"
echo "  docker compose logs -f api worker frontend"
