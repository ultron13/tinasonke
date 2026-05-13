# Changelog

All notable changes are documented here.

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
## 2026-05-13 17:43:08 UTC

- 308a38447b7bd7530e78b2312e7a24de58f05847: build(loop-8): Perform a final review. Ensure no missing files, remove dead

.build_log.jsonl                               |   1 +
 .dockerignore                                  |  20 +-
 .env.example                                   | 105 +++++-----
 .github/workflows/ci.yml                       | 145 ++++++--------
 .vibecoder_checkpoint.json                     |   8 +-
 CHANGELOG.md                                   | 260 +++----------------------
 Dockerfile                                     |  55 +++---
 SECURITY.md                                    |  53 +++++
 docker-compose.yml                             | 118 +++++------
 src/infrastructure/config/env.ts               |  85 ++++++--
 src/infrastructure/logging/logger.ts           |  67 +++----
 src/interfaces/http/middleware/auth.ts         | 130 +++++++++++--
 src/interfaces/http/middleware/correlation.ts  |  28 +++
 src/interfaces/http/middleware/errorHandler.ts |  70 ++++---
 src/interfaces/http/middleware/security.ts     |  77 ++++++++
 src/interfaces/http/middleware/validate.ts     |  44 +++--
 16 files changed, 664 insertions(+), 602 deletions(-)

## 2026-05-13 17:46:39 UTC

- 59e9f90b9f134b7b0bdc4c0cc61caf306719cb9a: fix(iter-1): address test failures [passed=0 failed=0 skipped=0]

.build_log.jsonl                             |   1 +
 .vibecoder_checkpoint.json                   |   8 +++---
 CHANGELOG.md                                 |  26 +++++++++++++++++++
 package.json                                 |  36 +++++++++++++++------------
 tests/__pycache__/test_smoke.cpython-312.pyc | Bin 0 -> 891 bytes
 tests/smoke.test.mjs                         |  16 ++++++++++++
 tests/test_smoke.py                          |  14 +++++++++++
 7 files changed, 81 insertions(+), 20 deletions(-)

## 2026-05-13 17:49:04 UTC

- dfcb692dd7991fa555dd6111492359e9024574d8: fix(iter-2): address test failures [passed=1(+1) failed=0(+0)]

.build_log.jsonl                                      |   1 +
 .vibecoder_checkpoint.json                            |  18 ++++++++++++------
 CHANGELOG.md                                          |  13 +++++++++++++
 package.json                                          |   5 +----
 .../test_smoke.cpython-313-pytest-8.3.5.pyc           | Bin 0 -> 2711 bytes
 5 files changed, 27 insertions(+), 10 deletions(-)

