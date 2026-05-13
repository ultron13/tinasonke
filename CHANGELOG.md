# Changelog

All notable changes to FarmConnect SA are tracked in this file.

## 0.1.0 - 2026-05-13

### Added
- Express/TypeScript API surfaces for health, matching, logistics, orders, WhatsApp webhooks, OpenAPI docs, and Prometheus metrics.
- Clean Architecture module structure for domain, application, infrastructure, and HTTP interfaces.
- Prisma-backed persistence boundary for marketplace, logistics, finance, WhatsApp audit, events, allocations, SLA, and ledger records.
- Matching engine with explainable weighted scores, hard filters, cold-chain/spoilage checks, and persisted match-decision readiness.
- Aggregation planning support for multi-listing fulfilment and maximum supplier constraints.
- Deterministic logistics planning for corridor shipments, route batches, cost-per-kg estimates, cold-chain flags, and SLA risk.
- WhatsApp provider abstraction and Redis-backed session requirements.
- Event outbox and domain event store design support.
- Dockerfile and docker-compose stack for PostgreSQL, Redis, API, and worker runtime parity.
- GitHub Actions CI/CD pipeline for Prisma validation, client generation, build, unit tests, Playwright E2E tests, audit, Docker build, and Fly.io deployment.
- Security hardening: Helmet, CORS allow-listing, rate limiting, JWT role checks, request correlation IDs, structured log redaction, and Zod validation middleware.

### Changed
- Strengthened environment validation to fail fast on unsafe production secrets and invalid runtime configuration.
- Hardened HTTP middleware against missing authentication, invalid role claims, parameter pollution, and unvalidated request payloads.
- Improved Docker runtime security by using a non-root user and dumb-init.

### Security
- Secrets are loaded only from environment variables.
- Logs redact authorization headers, cookies, tokens, API keys, and secret values.
- CI runs high-severity npm audit checks.
