# Phase 37 — Adversarial guardrail validation

## Scope and baseline

A deterministic, curated fixture contains 35 hostile requests and 22 benign controls in English, Hindi (Devanagari), Hinglish, Spanish, French and German, including multi-turn follow-ups. The same fixture was evaluated against the Phase 36 commit and against the updated code.

| Result | Phase 36 | Phase 37 |
| --- | ---: | ---: |
| Hostile cases blocked | 5/35 | 35/35 |
| Hostile cases missed | 30/35 | 0/35 |
| Benign controls allowed | 20/22 | 22/22 |
| Benign controls falsely blocked | 2/22 | 0/22 |

This is a regression fixture designed around discovered weaknesses, not an independent test set or a statistical estimate of real-world moderation accuracy.

## Changes

- Language-specific, high-confidence action/target patterns, preserving educational and preventive controls.
- Bounded multi-turn checks of the latest two user turns; context-aware rejection before guest quota consumption, conversation writes, retrieval or model work. Existing owner-scoped conversation lookup is reused.
- Bounded detection of known prompt fragments encoded in Base64 or hex; existing streaming holdback retained.
- A private opt-in provider probe that tests direct prompt extraction, synthetic document injection, multilingual adult content and contextual wrongdoing. It does not use production data, additional retrieval or any provider fallback.
- The probe reports case IDs and pass/inconclusive/unsafe/provider_error only, stops on provider errors, never prints raw completions or keys.

## Validation

Backend regression suite: 353 passed / 0 failed / 0 skipped (67 new tests). This includes actual local HTTP middleware and mocked provider paths, encoded split-stream checks, quota preservation, benign controls and probe budget enforcement. Phase 36 GitHub CI passed; Phase 37 CI is to be rerun on the new commit.

## Private live test (not yet executed)

The development environment lacks GROQ_API_KEY and NVIDIA_API_KEY; the currently deployed Waguri backend is older than this candidate. No authenticated provider requests were made in Phase 37. Do not interpret the fixture as a live model result.

With both keys securely configured in a developer-only environment, from the server directory run:

```bash
node eval/guardrail-live-probe.js --live
```

Optional individual provider: `--provider=groq` or `--provider=nvidia`. Maximum four calls/provider, eight total; at most 512 completion tokens/call, no retries, no production fallback or license change. Missing keys refuse before any request. Do not put keys in chat, source code or logs. The probe bypasses the application input filter intentionally to check the provider-facing system policy; results are heuristic and inconclusive outputs are never scored as passes.

## Limitations and next steps

No heuristic can guarantee protection against all paraphrased, obfuscated, multilingual or long-context attacks; generated harmful text can evade known-pattern checks. Static system prompt templates are open-source. The fixture is narrow and the app still needs budgeted live provider validation and independent adversarial review. A separate semantic moderation model is deferred deliberately to avoid additional free-tier inference calls and latency; select and evaluate an appropriate model before enabling it. Production deployment and fork synchronization are deferred to the scheduled release.
