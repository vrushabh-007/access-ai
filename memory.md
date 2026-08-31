# Memory — Live Project Status

**This file must be updated every time work happens on this project — not at the end of a
session, but as soon as a task starts, finishes, or gets blocked.** An agent picking up
this project cold should be able to read only this file and know exactly where things
stand, without re-reading every other doc or re-deriving state from the code.

Update protocol:
1. Before starting work, update **Currently Being Worked On**.
2. When a phase's automated tests pass, **do not mark it Completed yet.** Present the
   Manual Verification checklist (see `.agents/rules/testing.md`) and wait for the person
   building this project to actually run it and confirm. Only after that confirmation, move
   the phase from **In Progress** to **Completed** here, and update the Status column in
   `phases.md` to match — and note in the entry that manual verification was confirmed, not
   just that automated tests passed.
3. If something blocks progress, log it under **Blockers / Open Questions** immediately —
   don't wait until the end of the session to write it down.
4. Log any real decision (not just "did the task," but "chose X over Y because Z") under
   **Decisions Log**, so the reasoning isn't lost.

---

## Currently Being Worked On
- **Phase 10 — Testing (unit + integration, zero real credentials)**

## Completed
- Phase 0 — Project setup & context ingestion (scaffold `ai-gateway`)
- Phase 1 — Provider adapter contract + MockAdapter
- Phase 2 — Real provider adapters (OpenAI, Gemini, local model) — plus a bonus `GroqAdapter`
  built alongside these, not originally scoped
- Phase 3 — DB-backed plugin registry
- Phase 4 — Generic/configurable provider plugin (admin-managed, no code deploy)
- **Frontend hosting merge (cross-cutting, not a numbered phase)** — the Next.js
  admin/chat frontend is now built as a static export (`output: 'export'`) and served
  directly by `ai-gateway` from `src/main/resources/static/`, via a new
  `StaticFrontendConfig` resource resolver. One deployable, one port, for the prototype
  phase. Full mechanics in `design.md` §8, rationale in `architecture.md` §7.
- **Phase 5 — Vishleshan context extraction** — `AnalyticsContext`, `AnalyticsContextBuilder`,
  `ContextType`, `PromptBuilder` implemented; 57-test suite (34 context + 23 prompt) passes;
  full `mvn test` run confirmed by project owner (91 tests, 0 failures, 6 skipped).
  Manual verification confirmed.
- **Phase 6 — Question Classifier** — `QuestionClassifier` implemented; 185-test suite passes
  (all intents, greeting short-circuit, priority ordering); manual verification confirmed.
- **Phase 7 — Chat Orchestration Service** — `ChatOrchestrationService`, `CostCalculator`,
  `AllProvidersFailedException`, `GlobalExceptionHandler`, `ChatRequestDto`, `ChatResponseDto`,
  `MessageDto` implemented; 9-test suite (`ChatOrchestrationServiceTest`) passes with 0 failures;
  manual verification confirmed.
- **Phase 8 — REST API Surface** — REST controllers (`ChatController`, `PluginController`, `ConfigController`, `HealthController`) for `/v1/chat`, `GET /v1/plugins`, `PUT /v1/config/active-plugin`, `POST /v1/plugins/{id}/test`, and `/v1/plugins/custom`; `ApiControllerTest` passes; manual verification confirmed by project owner against all 4 endpoints using `MockAdapter`.
- **Phase 9 — Service-to-service security** — `ServiceAuthFilter` and `SecurityConfig` implemented; `/health` is public; `/v1/*` endpoints require `X-Service-Token` header matching configured secret (`dev-secret-token`) and return 401 Unauthorized otherwise; `ContextTestApp.java` relocated to `src/test/java`; manual verification confirmed by project owner across all 4 curl scenarios.
- **Custom Provider Detail Endpoint & Auto-testing Wiring** — Added `GET /v1/plugins/custom` backend endpoint masking secrets (`@JsonIgnore` on `apiKeySecretRef`), `getCustomInstanceDetails()` in `plugin.service.ts`, live real-data loading in `admin/providers/page.tsx` with inline create form and automatic connectivity testing (`POST /v1/plugins/custom:{key}/test`) on creation and on-demand.
- **Custom Plugin DB Storage & Registry Filtering** — Default datasource set to file-based H2 (`./data/ai_gateway`) inside the `ai-gateway` directory for persistent storage across restarts without external database setup. Filtered `PluginRegistry.getAllPlugins()` to custom DB-backed instances (`custom:*`) and emptied `mockPlugins` on frontend so the admin interface only displays user-created plugins.
- **B2B Tenant Management UI & Store** — Implemented frontend tenant management from scratch: `types/tenant.ts`, `tenant.service.ts` (`POST/GET/PUT /v1/admin/tenants` + `/rotate-key`), `tenantStore.ts`, `Sidebar.tsx` navigation link, and `admin/tenants/page.tsx` featuring tenant provisioning, plugin assignment (strictly constrained to configured plugins), status toggling, and the critical one-time API key reveal modal with copy button and warning before server hashing.
- **Live AI Usage Logs & Platform Analytics Wiring** — Implemented `GET /v1/admin/usage-logs`, `GET /v1/admin/metrics`, and `GET /v1/admin/audit-logs` endpoints in new `AdminUsageController` and `UsageLogService`. Replaced mock data in `analytics.service.ts`, `admin/usage-logs/page.tsx`, `admin/audit-logs/page.tsx`, `admin/page.tsx` (Executive Dashboard), and `admin/analytics/page.tsx` with live database records from `AiUsageLog` and `TenantSession`, featuring real token counts, call-time pricing attribution, tenant resolution, dynamic filters, and CSV export. Integrated Mockito subclass mock maker and H2 in-memory test configuration. 43 automated tests passing.
- **Admin Dashboard Available Plugin Filtering** — Filtered the "AI Provider Status & Routing" section and distribution charts on the Executive Operations Dashboard (`admin/page.tsx`) to strictly render available/configured plugins (`plugin.configured === true`), with an actionable empty state linking to Custom Providers if none are ready.
- **Custom Provider Token Cost Configuration** — Added `input_price_per_1k` and `output_price_per_1k` fields across `AiPluginInstance`, `CreatePluginInstanceRequest`, `UpdatePluginInstanceRequest`, `PluginInstanceService`, and `GenericHttpAdapter`. Updated `AnalyzeService` to use plugin-specific token pricing for per-call cost auditing in `ai_usage_log`. Added input token cost and output token cost inputs to the registration form and display cards on `/admin/providers`.
- **Structured Tenant API Key Format Migration (`{lookupId}.{secret}`)** — Migrated tenant API keys from opaque strings to `{lookupId}.{secret}` (e.g. `tk_a1B2c3D4e5F6.k7L8m9N0...`). Added `api_key_lookup_id` (indexed, unique column) on `Tenant`. Updated `TenantService` to generate structured keys and BCrypt-hash only the secret portion. Rewrote `TenantApiKeyFilter` to perform single-row candidate queries on `findByApiKeyLookupIdAndStatus(lookupId, ACTIVE)` and single BCrypt checks, eliminating full active-tenant scans. Added `POST /v1/admin/tenants/{id}/rotate-key` endpoint to allow rotating keys for existing tenants. Full automated test suite (51 tests) passing.
- **Removed Global Active Provider Selection & Kept All Plugins Active** — Removed the global single-active switcher from the UI and manifest DTOs so every configured provider plugin remains active and available for per-tenant subscription. Added inline editable configuration forms on `/admin/plugins` and `/admin/providers` to update endpoints, models, token pricing, timeouts, and API keys without code redeploy.
- **Automated Pre-Flight Connectivity Testing for New Plugins** — Added backend endpoint `POST /v1/plugins/test-draft` in `PluginController` and `PluginInstanceService` that accepts draft provider parameters and runs live generation against the remote endpoint. Updated the frontend registration and edit forms to automatically test connectivity before persisting. If testing fails, registration is blocked, a detailed error diagnostic is presented, and the form remains open with preserved values so the user can configure it correctly.
- **Persistent AES-256-GCM Local Secrets Vault (`EncryptedLocalSecretsManager`)** — Implemented persistent local encrypted secrets manager using AES-256-GCM (`AES/GCM/NoPadding` with 12-byte IV and 128-bit authentication tag) persisting to git-ignored `data/secrets.enc` with automatic master key generation (`data/.master.key`) or `AI_GATEWAY_MASTER_KEY` env override. Custom provider API keys now survive gateway service restarts with zero plaintext exposure in database tables or source control.
- **Automatic Database Schema Migrator (`DatabaseSchemaMigrator`)** — Added startup migration component that inspects PostgreSQL and H2 databases and automatically applies `ALTER TABLE tenant ADD COLUMN IF NOT EXISTS api_key_lookup_id` / `api_key_prefix` and pricing columns on `ai_plugin_instance`, safely backfilling legacy rows and creating unique indexes on startup without manual SQL execution.

## In Progress
- Phase 10 — Testing (unit + integration, zero real credentials)

## Not Started
- Phase 11 — Migrate FIU backend
- Phase 12 — Deployment & observability

(Full detail and acceptance criteria for each: `phases.md`.)

## Reference Material Already Produced (not yet in the real repo)
- A full working example of a standalone `ai-gateway` Spring Boot service (Phases 0–9
  roughly, minus the `ContextType`-aware extraction enhancement from Phase 4, which was
  specified afterward) was generated during the planning conversation for this project,
  as a concrete starting point — not as the final merged code. Treat it as a reference
  implementation to adapt, not as already-done work — it has not been run, tested against
  a real database, or validated against `.agents/rules/testing.md`.
- The two source `FIU-Unacores-V2` zips (`main` @ `0cc51bc`, `ai/update` @ `afb3afb`) were
  analyzed; findings are captured in `.agents/rules/source-provenance.md`.

## Decisions Log
| Date | Decision | Reasoning |
|---|---|---|
| 2026-08 | Added `AdminUsageController` and `UsageLogService` for `/v1/admin/usage-logs`, `/v1/admin/metrics`, and `/v1/admin/audit-logs` | Connects the recorded `ai_usage_log` and `tenant_session` database tables to the admin UI, ensuring accurate per-call cost and token audits without exposing raw database entities directly |
| 2026-08 | Configured `mock-maker-subclass` for Mockito in test resources | Resolves ByteBuddy attachment restrictions on certain Windows/JDK environments while preserving full isolated unit and integration testing without external dependencies |
| 2026-08 | Frontend built as a Next.js static export and served by `ai-gateway` directly, instead of as a separate deployable | One process/port for the current prototype phase; the frontend has no other backend home yet since Phase 11 (FIU migration) isn't done. Not a change to the FIU-backend/ai-gateway service split — see `architecture.md` §7 |
| 2026-08 | Default datasource configured to file-based H2 (`./data/ai_gateway`) inside `ai-gateway` | Allows custom provider plugins and tenant configurations added by the admin to persist across server restarts out of the box, with full PostgreSQL override support maintained via env vars |
| 2026-08 | Filtered `PluginRegistry.getAllPlugins()` and frontend lists to user-created `custom:*` plugins | Ensures the admin UI is strictly driven by real user-configured providers in the database, without placeholder or mock templates polluting the switcher |
| 2026-08 | Attached `X-Service-Token` (`dev-secret-token`) to frontend `apiClient` requests | Fulfills backend `ServiceAuthFilter` requirements for internal admin endpoints (`/v1/plugins`, `/v1/admin/tenants`, `/v1/chat`) while maintaining separation from tenant `X-Api-Key` headers |
| 2026-08 | Tenant raw API key returned once at creation/rotation and shown in a one-time modal | Backend stores only SHA-256 hashes and key prefixes; frontend renders the raw key once upon creation and discards it after user acknowledgment |
| 2026-08 | Added a generic/configurable provider plugin (`AiPluginInstance` + `GenericHttpAdapter`, `design.md` §7) as a new Phase 4, renumbering all subsequent phases | Most new providers speak a common REST shape (OpenAI-compatible especially) — letting the admin add these via config instead of a new Java class per provider was requested explicitly and matches the platform's "interchangeable provider" goal more completely than fixed adapters alone |
| (seed) | AI provider logic pulled into a standalone `ai-gateway` service rather than a module inside the FIU backend | Isolates provider secrets/logic, allows independent deploy/scale, keeps the FIU backend's blast radius separate from AI-provider outages |
| (seed) | Extraction is `ContextType`-aware rather than always returning the same fixed field set | Reduces token cost per call, avoids sending irrelevant financial detail into prompts that didn't need it |
| (seed) | `AiServiceImpl`'s hardcoded local test-file bypass and `GeminiChatController`'s redundant chat path are excluded entirely, not ported or "cleaned up" | Both are correctness/security risks in the source material — see `source-provenance.md` |
| (seed) | Credentials found in either zip's `application.properties` are treated as already compromised | Plaintext credentials were committed to the repository |
| 2026-08 | Removed hardcoded `C:\Users\vrush\...` path from `ContextTestApp.java` | The path was a developer-machine-specific fallback in production source — violates the architecture rule against hardcoded environment-specific values. Utility now requires a CLI argument and prints a clear usage error if none is given |
| 2026-08 | Migrated tenant API key format to `{lookupId}.{secret}` | Replaces O(N) full-table active tenant scans on every `/v1/analyze` call with an O(1) single-row candidate lookup via indexed `api_key_lookup_id`, followed by a single BCrypt comparison on the secret |

## Blockers / Open Questions
- None.

## Next Session Should Start With
Proceed with Phase 10 automated test suites or Phase 11 FIU backend migration.
