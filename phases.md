# Phases — Build Plan & Status

Each phase has a **Status** column. Valid values: `Not Started`, `In Progress`, `Blocked`,
`Done`. A phase moves to `Done` only when its Acceptance Criteria pass — not when the code
merely exists. Update the Status column here *and* the corresponding entry in `memory.md`
whenever a phase's state changes. Detailed build prompts for each phase (for use with
Antigravity or any coding agent) live in the separate prompt-pack PDF generated earlier in
this project's setup — this file tracks status and acceptance criteria, not prompt text.

*(Renumbered 2026-08 to insert the generic/configurable provider plugin as its own phase —
see `design.md` §7 and the Decisions Log in `memory.md` for why.)*

| # | Phase | Status |
|---|---|---|
| 0 | Project setup & context ingestion (scaffold `ai-gateway`) | Done |
| 1 | Provider adapter contract + `MockAdapter` | Done |
| 2 | Real provider adapters (OpenAI, Gemini, local model) | Done |
| 3 | DB-backed plugin registry | Done |
| 4 | Generic/configurable provider plugin (admin-managed, no code deploy) | Done |
| 5 | Vishleshan context extraction — ported + `ContextType`-aware | Done |
| 6 | Question classifier | Done |
| 7 | Chat orchestration service | Done |
| 8 | REST API surface (`/v1/chat`, `/v1/plugins`, etc.) | Done |
| 9 | Service-to-service security | Done |
| 10 | Testing (unit + integration, zero real credentials) | Not Started |
| 11 | Migrate FIU backend to call `ai-gateway` | Not Started |
| 12 | Deployment & observability | Not Started |

## Phase Details & Acceptance Criteria

### Phase 0 — Project Setup & Context Ingestion
Scaffold the standalone `ai-gateway` Spring Boot 3.2.5 / Java 17 Maven project with the
package structure in `.agents/rules/coding-standards.md`, base config, and a `/health`
endpoint.
**Done when:** service starts locally; `/health` returns 200 with no auth.

### Phase 1 — Provider Adapter Contract + MockAdapter
Define `LlmProviderAdapter`, `LlmAdapterResponse`, `TokenEstimator`; implement `MockAdapter`
as the zero-cost, zero-credential default.
**Done when:** unit test confirms `MockAdapter.generate(...)` returns text and positive
token counts.

### Phase 2 — Real Provider Adapters
Implement `OpenAiAdapter`, `GeminiAdapter` (with 429 retry/backoff), `LlamaAdapter` (local
model server contract).
**Done when:** each adapter works against a real/sandboxed credential when configured, and
correctly reports `isConfigured() = false` when it isn't.

### Phase 3 — DB-Backed Plugin Registry
Build `AiProviderConfig`/`AiUsageLog` entities + repositories and `PluginRegistry`
(active/fallback resolution, validated activation, manifest listing).
**Done when:** switching the active plugin persists and is immediately reflected with no
restart; activating an unconfigured plugin is rejected.

### Phase 4 — Generic/Configurable Provider Plugin
Per `design.md` §7: add `RequestFormat` enum, `AiPluginInstance` entity + repository,
`GenericHttpAdapter` (parameterized per-instance, supporting `OPENAI_CHAT_COMPLETIONS` and
`CUSTOM_JSON_PATH`), registry loading of enabled instances alongside the built-in beans,
and the admin endpoints `POST/PUT/DELETE /v1/plugins/custom[/{instanceKey}]`. API keys for
these instances must be written to the secrets manager, never stored in the database — see
`.agents/rules/security.md`.
**Done when:** an admin can add a new OpenAI-compatible provider (e.g. a sandboxed/test
endpoint) purely via the `/v1/plugins/custom` API, see it appear in `GET /v1/plugins`,
activate it via `PUT /v1/config/active-plugin`, and successfully route a `/v1/chat` call
through it — with zero code changes or redeploy; deleting the currently-active instance is
correctly rejected.

### Phase 5 — Vishleshan Context Extraction
Port `AnalyticsContext`/`AnalyticsContextBuilder`/`PromptBuilder` per
`.agents/rules/source-provenance.md`; add `ContextType`-aware extraction per
`.agents/rules/vishleshan-context.md`.
**Done when:** per-`ContextType` unit tests confirm only relevant fields are populated for
each type.

### Phase 6 — Question Classifier
Deterministic keyword-based `QuestionClassifier`, with greeting short-circuit preserved.
**Done when:** one representative test per `ContextType`, plus greeting and ambiguous-case
tests, all pass.

### Phase 7 — Chat Orchestration Service
Ties classification, extraction, registry resolution, fallback, and usage logging together
behind `ChatOrchestrationService.chat(...)`.
**Done when:** end-to-end test against `MockAdapter` covers greeting bypass, grounded
question with correct usage log, and fallback-on-failure.

### Phase 8 — REST API Surface
`POST /v1/chat`, `GET /v1/plugins`, `PUT /v1/config/active-plugin`,
`POST /v1/plugins/{id}/test`, global exception handling.
**Done when:** all four endpoints work via curl/Postman using only `MockAdapter`.

### Phase 9 — Service-to-Service Security
`X-Service-Token` filter ahead of all routes except `/health`.
**Done when:** unauthenticated requests to `/v1/*` return 401; `/health` remains open.

### Phase 10 — Testing
Full suite per `.agents/rules/testing.md`, using H2 in-memory DB.
**Done when:** suite passes with zero real provider credentials configured anywhere.

### Phase 11 — Migrate FIU Backend
Replace `AiController`'s direct provider usage with calls to `ai-gateway`; delete
`AiServiceImpl`, `GeminiChatController`, and the old `LlmProvider` implementations; keep
`VishleshanService`/`VishleshanServiceImpl` in place, now just forwarding JSON onward.
**Done when:** existing chat-facing endpoints produce equivalent responses sourced entirely
through `ai-gateway`; no provider credential remains in the FIU backend's config.

### Phase 12 — Deployment & Observability
Dockerfile + independent CI for `ai-gateway`; structured logging on every provider call and
plugin switch; documented runbooks for provider-down scenarios.
**Done when:** service deploys independently of the FIU backend; a simulated primary
outage in staging is observable in logs and triggers fallback with no manual action.

## Future (Not Yet Scheduled)
- **Real Account Aggregator / Sahamati consent flow**, as a second ingestion path
  alongside PDF upload feeding the same pipeline. Not started, not blocking anything above.
