# Evidence integrity and regression measurement

The production pipeline now shares a structural citation parser between the
retrieval orchestrator, verification layer, cache and demo evaluation.

- An out-of-range reference or malformed citation range fails verification
  deterministically, before making a judge request. The existing one-revision
  path can suggest a correction without replacing the streamed answer.
- The client parser bounds range expansion and leaves unsafe numeric references\n  as literal text, preventing a pathological model output from freezing the UI.\n- The verifier checks that the *specific cited passages* support claims, not
  merely that a claim appears somewhere in the retrieved context.
- A generated answer with no evidence cannot get a grounded verification pass.
  An uncited answer may remain visible and an explicit abstention is allowed,
  but an unchecked answer is not treated as verified.
- The cache rejects structurally invalid or uncited entries on both lookup
  and write. The v3 corpus signature prevents older policy decisions from
  being reused; old records are not deleted.
- The two-case live smoke now reports original and suggested revision scores
  separately, using the same citation parser. Errors are not scored as
  successful responses. Unit tests use fictional fixtures and no provider keys.

Run the offline regression checks:

```sh
cd server
node --test test/citationIntegrity.test.js test/answerCache.test.js test/demoBaseline.test.js
npm run test:citations
npm run test:verification
npm run test:cancellation
```

These checks establish structural properties and workflow behavior; they
do not establish LLM semantic faithfulness, nor a percentage improvement in
live RAG accuracy. For a live smoke, use the instructions in
[Phase 2](phase-2-evaluation.md) and respect the public guest quota.
No new database migration, provider credential, or authentication setup is
required for this phase.
