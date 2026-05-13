# FarmConnect SA Enterprise Implementation Plan

## 1. Objective

Implement FarmConnect SA as a production-ready modular monolith using:

- Express.js
- TypeScript
- Prisma
- PostgreSQL
- Redis
- BullMQ
- WhatsApp provider abstraction
- Cloudflare R2-compatible media storage
- React/Vite frontend
- Docker Compose
- GitHub Actions CI/CD
- Vitest, Supertest, and Playwright tests

The implementation will satisfy the specification acceptance criteria:

- Prisma schema can generate a client.
- Express server exposes health, webhook, matching, logistics, and order route surfaces.
- Matching engine returns ranked, explainable recommendations.
- Aggregation service can create a batch plan from multiple listings.
- Logistics engine can plan a corridor shipment and estimate cost per kg.
- WhatsApp bot state machine can process farmer and buyer flows.
- Event bus supports domain handlers and persisted integration outbox messages.

---

## 2. Key Corrections From Previous Plan

The previous plan was incomplete. This corrected plan fixes the following issues:

1. The file inventory is now complete across backend, frontend, database, tests, and deployment.
2. Frontend files are placed under root-level `frontend/`, not under `src/`, to keep backend Clean Architecture boundaries clear.
3. Environment variable names are normalized and used consistently.
4. Deployment files include Docker, Docker Compose, GitHub Actions, and Fly.io process configuration.
5. Database models include mandatory specification areas:
   - Outbox
   - Domain event store
   - Allocation ledger
   - Financial ledger
   - SLA checkpoints
   - WhatsApp sessions and raw messages
   - GPS/ETA tracking
   - Contact policy violations
   - Reliability signals and scorecards
6. Test files are explicitly listed.
7. Error handling, validation, security, and idempotency are included as first-class implementation items.
8. No implementation placeholders or deferred stubs are planned.

---

## 3. Environment Variables

All runtime configuration will use the following exact names.

### API/runtime

