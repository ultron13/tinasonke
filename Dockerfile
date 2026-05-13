# syntax=docker/dockerfile:1.7

FROM node:20-alpine AS base

WORKDIR /app

ENV NPM_CONFIG_UPDATE_NOTIFIER=false \
    NPM_CONFIG_FUND=false \
    NPM_CONFIG_AUDIT=false

RUN apk add --no-cache \
    curl \
    libc6-compat \
    openssl

FROM base AS deps

COPY package*.json ./

RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

FROM deps AS build

ARG DATABASE_URL="postgresql://farmconnect:farmconnect_dev_password@localhost:5432/farmconnect?schema=public"
ENV DATABASE_URL=${DATABASE_URL}

COPY . .

RUN if [ -f prisma/schema.prisma ]; then npx prisma generate; fi

RUN npm run build

FROM base AS runtime

ENV NODE_ENV=production \
    PORT=3000

COPY --from=build /app /app

RUN chmod +x /app/scripts/docker-entrypoint.sh \
    && chown -R node:node /app

USER node

EXPOSE 3000

ENTRYPOINT ["/app/scripts/docker-entrypoint.sh"]
CMD ["api"]
