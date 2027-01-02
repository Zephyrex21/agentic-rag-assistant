# Fixed real-document retrieval challenge — January 2, 2027

New question set over three existing public engineering documents: architecture, Phase 38 reliability and release evidence. The test uses the repository's existing chunker and offline lexical/RRF proxy. It validates that each manually specified gold phrase exists before retrieval. The source file digests and questions are in the raw report.

| Cohort | Lexical top 1 | Lexical top 3 | Lexical + heading fusion top 1 | Fusion top 3 |
| --- | ---: | ---: | ---: | ---: |
| Explicit | 4/4 | 4/4 | 3/4 | 4/4 |
| Paraphrase | 1/4 | 4/4 | 1/4 | 4/4 |
| Cross-document | 0/4 | 2/4 | 0/4 | 2/4 |
| Total | 5/12 | 10/12 | 4/12 | 10/12 |

Observed misses: cache intent, and provider smoke evidence plus licensing. Fusion did not improve top-three coverage in this small test and reduced top-one coverage. Preserve the baseline; do not tune on these questions and claim unseen performance. A better follow-up separates cross-document evidence needs and evaluates independent holdout questions.

Reproduce from repository root:

```sh
node server/eval/real-docs-challenge.js
EVAL_OUTPUT=real-docs-challenge.json node server/eval/real-docs-challenge.js
```

[Raw recorded result](real-docs-challenge-2027-01-02.json). Executed in Node 24 from a local copy of the main commit's exact referenced source files. The existing production retrieval path was not called. No API requests, provider answer accuracy, citation correctness, abstention or production vector performance are measured. This is an authored diagnostic, not an external holdout or independent user evaluation.
