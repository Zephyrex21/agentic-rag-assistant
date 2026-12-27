<p align="center">
  <img src="docs/banner.svg" alt="Agentic Knowledge Engine" width="100%" />
</p>

<p align="center">
  <a href="https://agentic-rag-assistant-seven.vercel.app/"><strong>Live application</strong></a> ·
  <a href="docs/engineering-case-study.md">Engineering case study</a> ·
  <a href="docs/release-evidence.md">Measured results</a> ·
  <a href="docs/setup-deployment.md">Run locally</a>
</p>

<p align="center">
  <a href="https://github.com/Zephyrex21/agentic-rag-assistant/actions/workflows/ci.yml"><img src="https://github.com/Zephyrex21/agentic-rag-assistant/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <img src="https://img.shields.io/badge/license-MIT-0E6B57?style=flat-square" alt="MIT license" />
  <img src="https://img.shields.io/badge/Node.js-22+-0E6B57?style=flat-square" alt="Node.js 22 or later" />
  <img src="https://img.shields.io/badge/React-19-0E6B57?style=flat-square" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-strict-0E6B57?style=flat-square" alt="TypeScript strict" />
</p>

# Agentic Knowledge Engine

An evidence-first document intelligence workspace that retrieves, ranks, cites and verifies answers across uploaded documents. Rather than always executing a fixed vector search, a bounded tool-calling planner adapts retrieval to the question, and the user can inspect the resulting pipeline and exact supporting passages.

Built by [Saurabh Raj Shekhar (Zephyrex21)](https://github.com/Zephyrex21), Computer Science and Data Science undergraduate at NSUT.

## Product preview

[![Agentic Knowledge Engine landing page: document search illustration, live demo entry and navigation](docs/screenshots/homepage-ci.jpg)](https://agentic-rag-assistant-seven.vercel.app/)

*Actual automated browser screenshot from the optimized Phase 28–29 build, CI run [52102390102](https://github.com/Zephyrex21/agentic-rag-assistant/actions/runs/52102390102). The production frontend rollout is separate from the lab build.*

**Try the workspace:** open the live application, choose the public fictional demo corpus, ask a question, then inspect its cited source and pipeline trace. Use an existing answer to explore the interface without spending another model request. Render's free instance can take time to wake on the first request.

## What makes it different

| Capability | Engineering approach |
|---|---|
| Agentic orchestration | Bounded LLM tool calls for document search, document listing and deterministic calculation; fixed-pipeline fallback when planning fails. |
| Multi-stage retrieval | Dense vector + Postgres keyword search, reciprocal rank fusion (RRF), deduplication, adaptive top-K and batch LLM reranking. |
| Cross-document intelligence | Evidence-aware comparison, missing/conflicting-source reporting and grounded arithmetic. |
| Evidence-first answers | Streamed markdown, per-message citation mapping, exact indexed passages and separate retrieved vs. cited evidence. |
| Self-verification | Background support check; a suggested revision is shown for explicit acceptance. Optional extra retrieval on revision is off by default. |
| Pipeline observability | Stage timings, retrieval candidates, tool calls and verification outcomes from existing execution data. |
| Free-tier reliability | Corpus-scoped semantic caching, admission limits, token budgets, cancellation, model retirement fallback and optional provider failover. |
| Product experience | Document/folder organization, conversations, accessible responsive workspace, light/dark themes, lazy diagrams and export. |

## Architecture

```mermaid
flowchart TD
    Q["Question + authorized document scope"] --> C{"Verified cache hit?"}
    C -->|Yes| OUT["Cited answer + evidence"]
    C -->|No| P["Bounded tool-calling planner"]
    P -->|Search tools| H["Hybrid vector + full-text retrieval"]
    P -->|Planner failure| F["Deterministic retrieval"]
    F --> H
    P -->|Grounded arithmetic| CALC["Calculator"]
    H --> R["RRF · deduplication · reranking"]
    R --> E["Evidence + prompt budget"]
    CALC --> E
    P -->|No search needed| E
    E --> G["Groq generation · SSE"]
    G -->|Provider failure before answer| N["Optional NVIDIA fallback"]
    G --> OUT
    N --> OUT
    OUT --> V["Background verification"]
    V -->|Unsupported claims| REV["Suggested revision for user review"]
    P -. trace .-> T["Pipeline inspector"]
    R -. trace .-> T
    V -. trace .-> T
```

React / TypeScript and Vite on Vercel; Express on Render; Supabase (Postgres) for metadata, full-text retrieval and conversations; Pinecone for vectors; Jina AI for embeddings; Groq for generation and utility tasks. NVIDIA NIM is an optional answer-generation fallback for private testing, with a production licensing gate.

[Read the architecture and trade-offs](docs/architecture.md) · [Read the case study](docs/engineering-case-study.md)

## Measured engineering results

| Measure | Verified result | Scope |
|---|---:|---|
| Lighthouse performance | **98/100** (87 baseline) | Mobile lab audit of built landing page |
| Accessibility / best practices / SEO | **100 / 100 / 100** | Lighthouse lab audit; not accessibility certification |
| Initial JavaScript | **72,169 bytes gzip** | Static initial JS; workspace lazy-loaded |
| Backend route/regression tests | **227 passed** | CI with mocked dependencies |
| Frontend unit/component tests | **163 passed** | CI |
| Chromium browser scenarios | **6 passed** | Real browser, synthetic responses |
| Dependency advisories | **0 backend / 0 frontend** | Registry audit snapshot |
| Reference corpus | **45 cases** | 34 answerable, 11 abstention |
| Local lexical evidence coverage @3 | **32/34** | Offline retrieval proxy, not live accuracy |
| Independent provider smoke test | **HTTP 200; 14.7 s** | One synthetic NVIDIA inference from Render |

CI evidence: [Phase 28–29 regression and Lighthouse run](https://github.com/Zephyrex21/agentic-rag-assistant/actions/runs/52102390102) · [Baseline run](https://github.com/Zephyrex21/agentic-rag-assistant/actions/runs/52099077901) · [Detailed results and limitations](docs/release-evidence.md).

The project does not claim a measured overall RAG accuracy percentage. Offline corpus/scorer checks validate the harness and evidence retention; controlled live answers are small smoke samples.

## Quick start

Prerequisites: Node.js 22+, npm, and credentials for Groq, Jina AI, Pinecone and Supabase.

1. Clone the repository.
2. Create a Supabase project and apply `server/supabase/schema.sql` followed by **all** numbered migrations in order.
3. Create a Pinecone cosine index with 768 dimensions to match the default Jina embedding model.
4. Configure backend variables in `server/.env` from [the example](server/.env.example).

```bash
git clone https://github.com/Zephyrex21/agentic-rag-assistant.git
cd agentic-rag-assistant/server
cp .env.example .env
# Populate .env locally before starting.
npm ci
npm start
```

In a second terminal:

```bash
cd agentic-rag-assistant/client
npm ci
npm run dev
```

Open Vite's printed local URL. See [setup and deployment](docs/setup-deployment.md) for Windows, email authentication, service URLs, migration and provider configuration.

## Testing and evaluation

```bash
# In server/
npm ci
npm run test:routes
npm run eval
npm run eval:regression
node eval/retrieval-baseline.js
node eval/engineering-documents.js

# In client/
npm ci
npm test
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

These regression and offline evaluation commands do not require live model keys. CI also runs standalone backend suites, dependency audits and an informational Lighthouse audit.

For controlled provider-backed evaluation, follow [release evidence and reproducibility](docs/release-evidence.md). Do not rotate identities or keys to bypass free-tier quotas; never commit private data or credentials.

## Security and operational boundaries

- Account-scoped data access, private guest sessions and a read-only allowlisted public demo corpus when configured.
- Email OTP codes hashed at rest, single-use, expiring after 10 minutes and capped at 5 attempts. OAuth is available when configured.
- Request admission, rate limiting, bounded inputs and cancellation protect API usage.
- Documents are untrusted prompt data; prompt-level hardening helps but cannot guarantee immunity to injection.
- A provider-free public `/health` route; deeper diagnostics are protected by a separate secret in production.
- NVIDIA free developer endpoints are for private development/testing. The public production fallback is disabled unless appropriately licensed and explicitly enabled.
- Free hosting introduces cold starts and quota variability. Expanded live accuracy and independent accessibility/security review remain open.

[Deployment and configuration](docs/setup-deployment.md) · [Endpoint guide](docs/api-reference.md) · [Security and limitations](docs/architecture.md)

## Repository map

```text
client/                  React / TypeScript product workspace
server/src/routes/       Express endpoints and SSE
server/src/services/     Planner, retrieval, generation, verification and cache
server/src/db/           Scoped persistence
server/supabase/         Schema and ordered migrations
server/test/             Backend regression tests
server/eval/             Versioned golden corpus and evaluation tools
docs/                    Architecture, case study, validation and runbooks
.github/workflows/       Continuous integration
```

## Documentation

| Guide | Purpose |
|---|---|
| [Engineering case study](docs/engineering-case-study.md) | Design decisions, challenges, results and resume claims |
| [Architecture](docs/architecture.md) | Retrieval, resilience, observability and limitations |
| [Setup and deployment](docs/setup-deployment.md) | Environment, database, local run and release procedure |
| [API reference](docs/api-reference.md) | Endpoint contracts and streaming semantics |
| [Release evidence](docs/release-evidence.md) | Exact CI results, evaluation protocol and remaining gates |
| [Phase 38 reliability and grounding](docs/phase-38-reliability-grounding.md) | Deadline cancellation, numeric citation checks and cache intent regression |
| [Historical validation](docs/validation-report.md) | Earlier release hardening and offline results |
| [Phase 22–26 validation](docs/phase-22-26-validation.md) | Real-document tests, isolation and live question evidence |

## License

[MIT](LICENSE). Provider services and model access remain subject to their own terms.
