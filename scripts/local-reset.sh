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

echo "This will stop services and delete local PostgreSQL/Redis Docker volumes."
printf "Continue? [y/N] "
read answer

case "$answer" in
  y|Y|yes|YES)
    $COMPOSE --env-file "$ENV_FILE" down -v --remove-orphans
    $COMPOSE --env-file "$ENV_FILE" up --build -d
    echo "FarmConnect SA local environment has been reset."
    ;;
  *)
    echo "Reset cancelled."
    ;;
esac
