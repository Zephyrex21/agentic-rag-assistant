# API reference

[Back to README](../README.md) · [Setup and deployment](setup-deployment.md)

Base URL: local backend (default port 5000) or deployed API origin. JSON requests use the appropriate account/session credentials; guest routes honor the configured guest policy. Optional deployment access-key middleware is independent of account identity.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Provider-free service status; protected deep checks are optional |
| POST | `/api/auth/otp/request` | Request an email verification code |
| POST | `/api/auth/otp/verify` | Verify OTP and establish session |
| GET | `/api/auth/me` | Session and enabled authentication options |
| POST | `/api/auth/logout` | End session |
| GET | `/api/auth/oauth/:provider` | OAuth entry for configured providers (see router) |
| POST | `/api/documents/upload` | Multipart document upload; optional folderId; async processing |
| GET | `/api/documents/:id/status` | Ingestion status |
| GET | `/api/documents/:id/chunks` | Authorized indexed passages |
| GET | `/api/documents` | Scoped document list; optional folder filter |
| PATCH | `/api/documents/:id/folder` | Move document into folder or null |
| DELETE | `/api/documents/:id` | Delete authorized document and associated vectors |
| GET/POST | `/api/folders` | List/create scoped folders |
| DELETE | `/api/folders/:id` | Delete folder; its documents become uncategorized |
| GET/POST | `/api/conversations` | List/create conversations |
| GET/DELETE | `/api/conversations/:id` | Read/delete scoped conversation |
| POST | `/api/query` | Stateless question; streamed response |
| POST | `/api/conversations/:id/messages` | Contextual question; streamed response |
| PATCH | `/api/conversations/:id/messages/:messageId/revision` | Explicitly accept suggested revision |
| GET | `/api/usage` | In-memory usage summary |

## Streaming and evidence

Question endpoints use Server-Sent Events. The answer arrives incrementally; the `done` event finishes the initial answer and may be followed by `verified` or `revision_available` after background support checking. A suggested revision is not silently applied. The source list and pipeline trace accompany the answer, with per-message navigation to exact indexed chunks.

Client disconnects cancel eligible pending work; a partially emitted answer is never silently replayed by a fallback provider. The client should surface connection failures and respect quota/admission errors rather than aggressively retry.

For exact schemas and current validation rules see [routes](../server/src/routes), [app middleware](../server/src/app.js) and [client API implementation](../client/src/lib).
