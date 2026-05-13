# Changelog

All notable changes are documented here.

# Changelog

## 0.1.0

- Added Express TypeScript backend skeleton for FarmConnect SA.
- Added Prisma schema covering identity, organizations, catalog, supply, demand, matching, aggregation, orders, logistics, WhatsApp audit, event outbox, domain event store, allocation ledger, financial ledger, SLA checkpoints, contact policy, GPS, and ETA.
- Added structured JSON error handling with correlation IDs.
- Added JWT authentication, role authorization, validation middleware, Helmet, CORS, rate limiting, request logging, Prometheus metrics, OpenAPI JSON, and Swagger UI.
- Added domain models and application services for produce listings, orders, ledger postings, matching, aggregation, logistics, WhatsApp state machine, and contact policy scanning.
- Added public and protected API route surfaces for health, auth, matching, aggregation, logistics

FILE: package.json
## 2026-05-13 17:24:52 UTC

- e60eec8ab4588931fbdef83c0e7f0847377d620d: build(loop-2): Implement the backend using a test-driven approach. Create u

.build_log.jsonl                                   |   1 +
 .env.example                                       |  12 +
 .github/workflows/ci.yml                           |  42 ++
 .github/workflows/deploy-fly.yml                   |  25 +
 .vibecoder_checkpoint.json                         |   9 +
 CHANGELOG.md                                       |  10 +-
 Dockerfile                                         |  22 +
 docker-compose.yml                                 |  29 ++
 fly.api.toml                                       |  31 ++
 fly.worker.toml                                    |  11 +
 package.json                                       |  52 +++
 prisma/schema.prisma                               | 507 +++++++++++++++++++++
 src/app.ts                                         |  25 +
 src/application/aggregation/AggregationPlanner.ts  | 111 +++++
 src/application/aggregation/aggregation-service.ts |  63 +++
 .../events/IntegrationEventPublisher.ts            |  11 +
 src/application/logistics/RoutePlanningEngine.ts   |  89 ++++
 src/application/logistics/logistics-engine.ts      |  74 +++
 src/application/matching/MatchingEngine.ts         | 156 +++++++
 src/application/matching/MatchingFeatureVector.ts  |  16 +
 src/application/matching/matching-engine.ts        | 139 ++++++
 src/application/matching/types.ts                  |  52 +++
 src/application/orders/CreateOrderUseCase.ts       |  40 ++
 src/application/orders/order-service.ts            |  56 +++
 src/application/payments/PostLedgerEntryUseCase.ts |  19 +
 src/application/payments/ledger-service.ts         |  24 +
 src/application/whatsapp/ContactPolicyScanner.ts   |  31 ++
 .../whatsapp/ProcessInboundWhatsAppUseCase.ts      |  73 +++
 .../whatsapp/WhatsAppBotStateMachine.ts            |  92 ++++
 src/application/whatsapp/whatsapp-state-machine.ts |  78 ++++
 src/domain/catalog/Product.ts                      |  31 ++
 src/domain/common/DomainEvent.ts                   |  11 +
 src/domain/common/Role.ts                          |   9 +
 src/domain/demand/BuyerDemand.ts                   |  16 +
 src/domain/orders/Order.ts                         |  72 +++
 src/domain/organizations/Organization.ts           |  19 +
 src/domain/payments/Ledger.ts                      |  34 ++
 src/domain/supply/ProduceListing.ts                |  83 ++++
 src/domain/supply/ProduceListingRepository.ts      |   7 +
 src/domain/whatsapp/WhatsAppProvider.ts            |  15 +
 src/domain/whatsapp/WhatsAppSession.ts             |  21 +
 src/domain/whatsapp/WhatsAppSessionStore.ts        |   7 +
 src/infrastructure/auth/JwtService.ts              |  19 +
 src/infrastructure/auth/PasswordHasher.ts          |  12 +
 src/infrastructure/config/env.ts                   |  19 +
 src/infrastructure/events/outbox.ts                |  42 ++
 src/infrastructure/logging/logger.ts               |  36 ++
 src/infrastructure/metrics/metrics.ts              |  60 +++
 src/infrastructure/metrics/metricsRegistry.ts      |  66 +++
 .../repositories/InMemoryRepositories.ts           |  97 ++++
 src/interfaces/http/app.ts                         |  60 +++
 .../http/controllers/AggregationController.ts      |  36 ++
 src/interfaces/http/controllers/AuthController.ts  |  58 +++
 .../http/controllers/HealthController.ts           |  12 +
 .../http/controllers/LogisticsController.ts        |  29 ++
 .../http/controllers/MatchingController.ts         |  32 ++
 .../http/controllers/MetricsController.ts          |  13 +
 src/interfaces/http/controllers/OrderController.ts |  21 +
 .../http/controllers/WebhookController.ts          |  45 ++
 src/interfaces/http/middleware/auth.ts             |  36 ++
 src/interfaces/http/middleware/correlationId.ts    |   9 +
 src/interfaces/http/middleware/error-handler.ts    |  26 ++
 src/interfaces/http/middleware/errorHandler.ts     |  30 ++
 .../http/middleware/metrics-middleware.ts          |  14 +
 src/interfaces/http/middleware/notFound.ts         |  12 +
 src/interfaces/http/middleware/requestLogger.ts    |  26 ++
 src/interfaces/http/middleware/validate.ts         |  19 +
 src/interfaces/http/openapi.ts                     |  21 +
 src/interfaces/http/openapi/openApiDocument.ts     |  66 +++
 src/interfaces/http/routes.ts                      | 229 ++++++++++
 src/interfaces/http/routes/aggregationRoutes.ts    |  16 +
 src/interfaces/http/routes/authRoutes.ts           |  18 +
 src/interfaces/http/routes/healthRoutes.ts         |   7 +
 src/interfaces/http/routes/logisticsRoutes.ts      |  38 ++
 src/interfaces/http/routes/matchingRoutes.ts       |  65 +++
 src/interfaces/http/routes/metricsRoutes.ts        |   7 +
 src/interfaces/http/routes/openApiRoutes.ts        |   8 +
 src/interfaces/http/routes/orderRoutes.ts          |  23 +
 src/interfaces/http/routes/webhookRoutes.ts        |  23 +
 src/interfaces/http/types.ts                       |  15 +
 src/server.ts                                      |   8 +
 src/shared/correlation.ts                          |   9 +
 src/shared/errors.ts                               |  28 ++
 src/shared/id.ts                                   |   5 +
 src/shared/time.ts                                 |   7 +
 src/worker.ts                                      |  19 +
 tests/aggregation-service.test.ts                  |  27 ++
 tests/api-routes.test.ts                           |  58 +++
 tests/fixtures.ts                                  |  63 +++
 tests/integration/apiRoutes.test.ts                | 172 +++++++
 tests/logistics-engine.test.ts                     |  46 ++
 tests/matching-engine.test.ts                      |  23 +
 tests/order-and-ledger.test.ts                     |  45 ++
 tests/unit/AggregationPlanner.test.ts              |  96 ++++
 tests/unit/AuthServices.test.ts                    |  21 +
 tests/unit/ContactPolicyScanner.test.ts            |  13 +
 tests/unit/Ledger.test.ts                          |  38 ++
 tests/unit/MatchingEngine.test.ts                  |  37 ++
 tests/unit/Order.test.ts                           |  46 ++
 tests/unit/ProduceListing.test.ts                  |  30 ++
 tests/unit/RoutePlanningEngine.test.ts             |  40 ++
 tests/unit/WhatsAppBotStateMachine.test.ts         |  23 +
 tests/whatsapp-state-machine.test.ts               |  22 +
 tsconfig.json                                      |  18 +
 vitest.config.ts                                   |  19 +
 105 files changed, 4502 insertions(+), 1 deletion(-)

## 2026-05-13 17:31:51 UTC

- dbd25a1135e2b55caf1aa2e132c62b4b926c30f6: build(loop-3): Implement the frontend (pages, components, state management,

.build_log.jsonl                                |   1 +
 .vibecoder_checkpoint.json                      |   8 +-
 CHANGELOG.md                                    | 115 ++++++
 frontend/.env.example                           |   2 +
 frontend/eslint.config.js                       |  43 ++
 frontend/index.html                             |  17 +
 frontend/package.json                           |  41 ++
 frontend/src/App.tsx                            |  36 ++
 frontend/src/components/AppShell.tsx            |  87 +++++
 frontend/src/components/EmptyState.tsx          |  14 +
 frontend/src/components/ErrorAlert.tsx          |  13 +
 frontend/src/components/ErrorState.tsx          |  21 +
 frontend/src/components/JsonEditor.test.tsx     |  30 ++
 frontend/src/components/JsonEditor.tsx          |  37 ++
 frontend/src/components/LoadingState.tsx        |   8 +
 frontend/src/components/MetricCard.tsx          |  19 +
 frontend/src/components/ProtectedRoute.test.tsx |  25 ++
 frontend/src/components/ProtectedRoute.tsx      |  14 +
 frontend/src/hooks/useAsyncAction.ts            |  40 ++
 frontend/src/hooks/useAsyncResource.ts          |  43 ++
 frontend/src/lib/api-client.test.ts             |  72 ++++
 frontend/src/lib/api-client.ts                  | 196 ++++++++++
 frontend/src/lib/correlation.ts                 |   9 +
 frontend/src/lib/demo-data.ts                   | 171 ++++++++
 frontend/src/main.tsx                           |  22 ++
 frontend/src/pages/DashboardPage.tsx            |  74 ++++
 frontend/src/pages/LoginPage.test.tsx           |  61 +++
 frontend/src/pages/LoginPage.tsx                | 105 +++++
 frontend/src/pages/LogisticsPage.test.tsx       |  36 ++
 frontend/src/pages/LogisticsPage.tsx            | 160 ++++++++
 frontend/src/pages/MatchingPage.test.tsx        |  80 ++++
 frontend/src/pages/MatchingPage.tsx             | 176 +++++++++
 frontend/src/pages/NotFoundPage.tsx             |  15 +
 frontend/src/pages/OrdersPage.test.tsx          |  42 ++
 frontend/src/pages/OrdersPage.tsx               | 100 +++++
 frontend/src/pages/WhatsAppPage.test.tsx        |  47 +++
 frontend/src/pages/WhatsAppPage.tsx             | 127 ++++++
 frontend/src/state/app-state.test.tsx           |  43 ++
 frontend/src/state/app-state.tsx                | 135 +++++++
 frontend/src/styles.css                         | 495 ++++++++++++++++++++++++
 frontend/src/test/render.tsx                    |  15 +
 frontend/src/test/setup.ts                      |   9 +
 frontend/src/types/api.ts                       | 189 +++++++++
 frontend/src/vite-env.d.ts                      |   1 +
 frontend/tsconfig.json                          |  31 ++
 frontend/vite.config.ts                         |  32 ++
 46 files changed, 3053 insertions(+), 4 deletions(-)

## 2026-05-13 17:36:03 UTC

- e29e71bedec525ad15eea30b634e9041526e811b: build(loop-4): Create end-to-end tests using Playwright that cover critical

.build_log.jsonl                            |   1 +
 .vibecoder_checkpoint.json                  |   8 +-
 CHANGELOG.md                                |  52 +++
 frontend/e2e/auth.spec.ts                   |  49 +++
 frontend/e2e/helpers/apiMock.ts             | 480 ++++++++++++++++++++++++++++
 frontend/e2e/helpers/ui.ts                  | 232 ++++++++++++++
 frontend/e2e/navigation-and-errors.spec.ts  |  51 +++
 frontend/e2e/navigation.spec.ts             |  29 ++
 frontend/e2e/orders-crud-and-errors.spec.ts | 151 +++++++++
 frontend/e2e/orders-crud.spec.ts            |  61 ++++
 frontend/package.json                       |  26 +-
 frontend/playwright.config.ts               |  59 ++++
 12 files changed, 1180 insertions(+), 19 deletions(-)

## 2026-05-13 17:39:58 UTC

- f084d49276cf6805016a7e74d2572c34eb74cd24: build(loop-5): Create Dockerfile, docker-compose.yml, environment configura

.build_log.jsonl             |   1 +
 .dockerignore                |  27 ++++++++++
 .env.docker                  |  54 +++++++++++++++++++
 .env.example                 |  72 +++++++++++++++++++++----
 .vibecoder_checkpoint.json   |   8 +--
 CHANGELOG.md                 |  18 +++++++
 Dockerfile                   |  56 ++++++++++++++------
 docker-compose.yml           | 106 +++++++++++++++++++++++++++++++------
 scripts/dev-linux.sh         |   5 ++
 scripts/dev-macos.sh         |   5 ++
 scripts/dev.cmd              |   5 ++
 scripts/dev.ps1              |  35 +++++++++++++
 scripts/dev.sh               |  29 ++++++++++
 scripts/docker-entrypoint.sh | 122 +++++++++++++++++++++++++++++++++++++++++++
 scripts/local-down.cmd       |   4 ++
 scripts/local-down.ps1       |  27 ++++++++++
 scripts/local-down.sh        |  25 +++++++++
 scripts/local-reset.cmd      |   4 ++
 scripts/local-reset.ps1      |  35 +++++++++++++
 scripts/local-reset.sh       |  37 +++++++++++++
 scripts/local-up.cmd         |   4 ++
 scripts/local-up.ps1         |  40 ++++++++++++++
 scripts/local-up.sh          |  40 ++++++++++++++
 23 files changed, 715 insertions(+), 44 deletions(-)

## 2026-05-13 17:41:16 UTC

- e824fafc1c0c362d1d9808c2f87dc8969aac9a0f: build(loop-6): Create CI/CD pipeline configuration (GitHub Actions) that ru

.build_log.jsonl           |   1 +
 .github/workflows/ci.yml   | 200 +++++++++++++++++++++++++++++++++++++++++----
 .vibecoder_checkpoint.json |   8 +-
 CHANGELOG.md               |  29 +++++++
 4 files changed, 216 insertions(+), 22 deletions(-)

