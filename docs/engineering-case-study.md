# Agentic Knowledge Engine — Engineering case study

**Developer:** Saurabh Raj Shekhar (Zephyrex21), CSDS undergraduate, NSUT  
**Live demo:** [Open workspace](https://agentic-rag-assistant-seven.vercel.app/)  
**Source:** [GitHub](https://github.com/Zephyrex21/agentic-rag-assistant)

## Problem

Document assistants often retrieve semantically similar text without proving that the answer is supported. Exact entity names and pricing can be missed by vector-only search; unrestricted agent loops also consume scarce provider quotas.

## Design

```mermaid
flowchart LR
 Q[Question + scope] --> P[Bounded tool-calling planner]
 P --> H[Vector + keyword retrieval]
 H --> R[RRF + deduplication + reranking]
 R --> G[Streamed cited answer]
 G --> V[Background verification + revision]
 G --> E[Inspectable evidence and trace]
 P --> C[Deterministic calculator]
 C --> G
```

React/TypeScript workspace on Vercel; Express API on Render; Supabase document and conversation persistence with owner scoping; Pinecone dense vectors; Jina embeddings; Groq generation and optional NVIDIA answer fallback for private testing. The planner uses bounded retrieval tools, with deterministic fallback. Source passages are untrusted data, not instructions.

## Engineering trade-offs

- Hybrid full-text/vector retrieval and RRF help retain exact and semantic matches; adaptive reranking and deduplication use bounded candidates.
- Evidence-scoped citations and verification suggestions preserve the original streamed answer until the user explicitly accepts a correction.
- Semantic cache uses corpus signatures and owner/document scopes; stale ready-corpus changes make old entries unreachable.
- Request admission, memoization, cancellation and bounded evaluation protect the free tier.
- Read-only passage viewer requires no model or vector query. Static landing page defers workspace list calls; production CI guards dependency risk, regression tests and initial bundle size.

## Validation

- Offline golden reference: 45 questions, 34 answerable and 11 abstention; every answerable reference retained its expected facts after chunking.
- Two controlled live production questions on the fictional corpus passed the expected factual and abstention signals with scoped citations. This is a small smoke test, not a statistically meaningful accuracy rate.
- Remaining limitations: expanded authenticated semantic evaluation, end-to-end OTP sign-in smoke, quota variability, and cold starts on free hosting.

- Offline scorer regression: 226 generated positive/negative checks passed across the 45-case question fixture, and two recorded live responses passed replay. These results measure evaluator behavior rather than model accuracy.

## Latest measured engineering outcomes

- CI: 227 backend route/regression tests, 163 frontend tests and six real-browser scenarios with mock APIs passed.
- Mobile lab Lighthouse performance 87 → 98; accessibility, best practices and SEO 100; initial JavaScript 72,169 bytes gzip. The production rollout is pending.
- A private synthetic NVIDIA inference from Render returned HTTP 200 with an answer in 14.7 s. It does not demonstrate public production fallback or RAG answer quality.

See [release evidence](release-evidence.md) for run IDs, exact scope and reproducibility.

## Resume bullets

**Agentic Knowledge Engine | React, TypeScript, Node.js, Groq, Jina AI, Pinecone, Supabase**

- Built and deployed a full-stack agentic RAG workspace with tool-calling retrieval, hybrid semantic/keyword search, reciprocal rank fusion, reranking and token-streamed cited answers.
- Designed evidence-scoped verification, inspectable pipeline traces, corpus-versioned semantic caching and request-level quota safeguards for a free-tier deployment.
- Created a 45-case deterministic reference evaluation harness covering factual retrieval, comparisons and abstention, plus a bounded live smoke test with evidence and citation checks.

Avoid presenting the offline integrity rate or two-case smoke pass rate as a measured model accuracy percentage.
