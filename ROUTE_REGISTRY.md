# CREDI Route Registry

**Purpose:** canonical inventory of application routes and API handlers.  
**Baseline:** repository tree at commit `8260bb3492c54764b9d0d2ac82869309213a24ba`.  
**Status:** initial registry contract; route rows must be generated from source and reviewed. No route is certified by this template.

## Status vocabulary

- `DISCOVERED`: route exists in source; behavior not verified.
- `IMPLEMENTED`: implementation reviewed; automated behavior tests still required.
- `TESTED`: relevant automated tests pass at a recorded commit.
- `PREVIEW-VERIFIED`: exact commit deployed to Preview and critical E2E checks pass.
- `PRODUCTION-READY`: security, operational, recovery and release gates approved.
- `DEPRECATED`: replacement and removal plan documented.
- `BLOCKED`: known dependency or defect prevents release.

## Registry schema

| Route | Type | Domain | Protection / Auth | Roles | Data sensitivity | Owner | Status | Tests / Evidence | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

## Rules

1. Include every App Router page, layout, route handler, server action entry point and externally exposed webhook/API route in the generated inventory.
2. Record authentication separately from authorization. A session requirement does not prove role, ownership or tenant isolation.
3. Record public routes explicitly; do not infer public access from missing middleware.
4. Identify webhook signature verification, idempotency and replay handling.
5. Identify rate limits and abuse controls for public and authenticated endpoints.
6. Record PII, KYC/KYB, payment and financial-data exposure.
7. Link each route to unit/integration/E2E evidence and the exact commit SHA.
8. Do not mark routes `PRODUCTION-READY` based on static discovery or a successful build alone.
9. Generate route rows from the repository audit script, then review and enrich them; do not hand-invent endpoints.
