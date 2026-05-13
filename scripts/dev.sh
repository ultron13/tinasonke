#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required but was not found in PATH." >&2
  exit 1
fi

if docker compose version >/dev/null 2>&1; then
  COMPOSE_CMD=(docker compose)
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE_CMD=(docker-compose)
else
  echo "Docker Compose is required. Install Docker Compose v2 or docker-compose." >&2
  exit 1
fi

ENV_FILE="${FARMCONNECT_ENV_FILE:-.env.docker}"

if [ ! -f "$ENV_FILE" ]; then
  echo "Environment file '$ENV_FILE' was not found." >&2
  echo "Create it from .env.example or restore the committed .env.docker file." >&2
  exit 1
fi

exec "${COMPOSE_CMD[@]}" --env-file "$ENV_FILE" up --build "$@"
