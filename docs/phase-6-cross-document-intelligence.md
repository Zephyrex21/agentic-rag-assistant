# Phase 6 — Cross-document intelligence

Comparison, contradiction, reconciliation and synthesis requests now use a deterministic coverage policy. The existing hybrid retrieval results are diversified before batched reranking, and the final relevant passages are ordered with one leading passage per distinct document before extra passages fill the context. The original relevance order is retained for ordinary questions. Similar text from different files is retained for comparative questions so independent citations are not accidentally discarded.

The answer prompt directs the model to cite each side, identify disagreement and acknowledge missing evidence. The pipeline inspector reports how many distinct retrieved documents fit the answer context (not a claim that every selected or uploaded file was searched successfully). Citations follow the actual fitted chunks.

No new LLM, retrieval, embedding or database calls were added. Existing tool limits, token budgets and authorization scope remain unchanged. Coverage is limited to documents present in authorized retrieval results, and does not guarantee recall, correctness or exhaustive comparison. Live model quality requires a separate evaluation.

The homepage introduces seven rotating outcomes and five interactive, looping document illustrations. The light theme uses a plum-to-rose hero accent; the dark palette is retained. Reduced-motion preferences disable automatic changes.
