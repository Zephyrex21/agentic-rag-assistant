# Phase 13 — Document Evidence Explorer

Open Documents in the workspace and select the book icon beside a ready document to inspect the extracted passages exactly as stored. Navigate ten passages at a time, with source section labels, actual chunk positions, and accessible dialog controls.

The read-only `GET /api/documents/:id/chunks?limit=10&offset=0` endpoint checks document ownership and the guest demo allowlist, refuses non-ready documents, and scopes the chunk query by document ID and owner. It limits page size to 20 and uses a one-row lookahead for pagination. Responses are private/no-store.

No generation, embeddings, reranking, Pinecone searches, migrations or recurring requests. Only a metadata lookup and one bounded chunk query per page. The preview is extracted chunk text, not a reconstruction of the original document; overlapping passages may repeat. An older document without stored keyword-search chunks may have no available text.

Brevo authentication configuration is unchanged and remains pending live delivery validation.
