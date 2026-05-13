# Changelog

## 0.1.0

- Added Express TypeScript backend skeleton for FarmConnect SA.
- Added Prisma schema covering identity, organizations, catalog, supply, demand, matching, aggregation, orders, logistics, WhatsApp audit, event outbox, domain event store, allocation ledger, financial ledger, SLA checkpoints, contact policy, GPS, and ETA.
- Added structured JSON error handling with correlation IDs.
- Added JWT authentication, role authorization, validation middleware, Helmet, CORS, rate limiting, request logging, Prometheus metrics, OpenAPI JSON, and Swagger UI.
- Added domain models and application services for produce listings, orders, ledger postings, matching, aggregation, logistics, WhatsApp state machine, and contact policy scanning.
- Added public and protected API route surfaces for health, auth, matching, aggregation, logistics

FILE: package.json
