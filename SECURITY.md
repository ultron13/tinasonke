# Security Policy

## Supported Version

FarmConnect SA is currently pre-1.0. Security fixes are applied to the active `main` branch.

## Reporting a Vulnerability

Report suspected vulnerabilities privately to the maintainers. Do not open public issues containing exploit details, secrets, production identifiers, customer data, phone numbers, payment references, or provider webhook payloads.

Include:

- Affected endpoint or workflow.
- Steps to reproduce.
- Expected and actual impact.
- Whether authentication is required.
- Any relevant correlation IDs.
- Safe proof-of-concept payloads.

## Security Controls

The application enforces:

- JWT authentication and role-based authorization for protected API routes.
- Zod validation for public route payloads.
- Correlation IDs for request and event traceability.
- Structured JSON logs with secret redaction.
- Helmet security headers.
- CORS origin allow-listing.
- API and webhook rate limits.
- Environment-only secrets.
- PSP references only; no card or bank credential storage.
- Raw provider webhook retention for auditability.
- Idempotency support for commercial and webhook workflows.
- Append-only financial ledger principles.
- POPIA-aligned consent and audit trail requirements.

## Operational Requirements

Production deployments must use:

- Managed PostgreSQL.
- Managed Redis.
- TLS at the edge.
- Strong `JWT_SECRET` and `SESSION_SECRET` values with at least 32 random characters.
- Provider-specific webhook signature verification secrets.
- `prisma migrate deploy` for schema migrations.
- Independent API and worker scaling.
- High-severity dependency audit checks in CI.

## Data Handling

Sensitive data must not be written to logs. Direct buyer-seller contact leakage, off-platform payment requests, and suspected disintermediation attempts must be captured as compliance evidence and handled through platform-controlled workflows.
