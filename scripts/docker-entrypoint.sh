#!/usr/bin/env sh
set -eu

mode="${1:-api}"

has_npm_script() {
  script_name="$1"
  node -e "
    const pkg = require('./package.json');
    const scriptName = process.argv[1];
    process.exit(pkg.scripts && Object.prototype.hasOwnProperty.call(pkg.scripts, scriptName) ? 0 : 1);
  " "$script_name"
}

run_prisma() {
  if [ -x "./node_modules/.bin/prisma" ]; then
    ./node_modules/.bin/prisma "$@"
  else
    npx --no-install prisma "$@"
  fi
}

run_migrations() {
  if [ "${RUN_DB_MIGRATIONS:-false}" != "true" ]; then
    return 0
  fi

  if [ ! -f "prisma/schema.prisma" ]; then
    echo "RUN_DB_MIGRATIONS=true but prisma/schema.prisma was not found." >&2
    exit 1
  fi

  migration_command="${PRISMA_MIGRATION_COMMAND:-auto}"

  case "$migration_command" in
    auto)
      if find prisma/migrations -mindepth 1 -maxdepth 1 -type d 2>/dev/null | grep -q .; then
        echo "Running Prisma migrations: migrate deploy"
        run_prisma migrate deploy
      else
        echo "No Prisma migrations found. Running Prisma db push for local bootstrap."
        run_prisma db push
      fi
      ;;
    "migrate deploy")
      echo "Running Prisma migrations: migrate deploy"
      run_prisma migrate deploy
      ;;
    "db push")
      echo "Running Prisma db push"
      run_prisma db push
      ;;
    none|false|off)
      echo "Prisma migration command disabled."
      ;;
    *)
      echo "Unsupported PRISMA_MIGRATION_COMMAND: ${migration_command}" >&2
      echo "Supported values: auto, migrate deploy, db push, none" >&2
      exit 1
      ;;
  esac
}

start_api() {
  run_migrations

  if has_npm_script "start:api"; then
    exec npm run start:api
  fi

  if has_npm_script "start"; then
    exec npm run start
  fi

  if [ -f "dist/interfaces/http/server.js" ]; then
    exec node dist/interfaces/http/server.js
  fi

  if [ -f "dist/server.js" ]; then
    exec node dist/server.js
  fi

  if [ -f "dist/index.js" ]; then
    exec node dist/index.js
  fi

  echo "Unable to start API. Add a package.json script named start:api or start, or build to dist/server.js or dist/index.js." >&2
  exit 1
}

start_worker() {
  if has_npm_script "start:worker"; then
    exec npm run start:worker
  fi

  if has_npm_script "worker"; then
    exec npm run worker
  fi

  if [ -f "dist/worker.js" ]; then
    exec node dist/worker.js
  fi

  if [ -f "dist/infrastructure/queue/worker.js" ]; then
    exec node dist/infrastructure/queue/worker.js
  fi

  echo "Unable to start worker. Add a package.json script named start:worker or worker, or build to dist/worker.js." >&2
  exit 1
}

case "$mode" in
  api)
    start_api
    ;;
  worker)
    start_worker
    ;;
  *)
    exec "$@"
    ;;
esac
