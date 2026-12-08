# CREDI Intelligence Dependency & Impact Graph

## Purpose

This graph is the first executable discovery layer for CREDI Intelligence Control Center. It connects source files, import/re-export relationships, App Router pages and handlers, test files, journey contracts, Supabase table/RPC references and SQL declarations.

## Execution

- `npm run intelligence:graph`: print the full graph as JSON.
- `npm run intelligence:graph:summary`: print graph totals and node categories.
- `npm run intelligence:graph:strict`: fail when journey-contract files are missing or TypeScript source parsing reports diagnostics.
- CI writes a commit-scoped JSON graph to a temporary file and archives it as a GitHub Actions artifact for 30 days. The artifact name includes the exact commit SHA.
- To export locally, run `node scripts/build-credi-intelligence-graph.mjs --out ./credi-intelligence-graph.json`.

The script uses the TypeScript compiler API already present in the repository. It is read-only and does not connect to or mutate Supabase, Stripe, Vercel, Cloudflare, LiveKit or production services.

## Relationships discovered

- `imports` / `reexports` / `dynamic-import`: statically resolved source dependencies.
- `journey-ui` / `journey-api` / `journey-test`: explicit links declared by `config/credi-journey-contracts.json`.
- `queries-table` / `calls-rpc`: Supabase client call references found in TypeScript AST.
- `declares-or-alters` / `declares-policy-for`: SQL table and policy-target declarations.
- `exports-http-method`: statically declared HTTP methods in App Router handlers.
- `requires-security-review`: security review signals declared for journeys; detection is only a string-based lead.

## Evidence interpretation

The graph is a static discovery map, not a proof of runtime behavior. It cannot certify deployed database state, RLS correctness, authorization semantics, webhook validity, provider health, end-to-end success, Preview deployment or production readiness. CI and runtime evidence must be stored separately and linked to the exact commit SHA and environment.

## Next evolution

1. Resolve re-export chains and route-to-service call graphs.
2. Enrich API nodes with Zod/OpenAPI request and response contracts.
3. Link SQL objects to migrations, RLS policies, grants, triggers and RPC bodies.
4. Ingest Vitest/Playwright results and deployment metadata as immutable evidence records.
5. Produce per-PR impact summaries from changed files through dependent APIs, data objects, journeys and tests.
6. Render the graph in the CREDI Intelligence Control Center UI with confidence and provenance visible on every edge.
