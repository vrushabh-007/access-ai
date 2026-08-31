# Security Rules — This Project

## Service-to-Service Auth
Every request to `ai-gateway` except `GET /health` must carry a valid `X-Service-Token`
header matching the service's configured shared secret. This check happens in a filter,
before any controller logic runs. `ai-gateway` has no per-end-user authentication of its
own — end-user identity and authorization are entirely the calling backend's
responsibility. Do not add a second, competing auth mechanism to `ai-gateway`.

## The Bundled Frontend Must Never Carry the Service Token
Since Phase 4 (see `architecture.md` §7), `ai-gateway` also serves the admin/chat
frontend as static files. **The browser-shipped frontend code must never attach
`X-Service-Token` to its own `/v1/*` calls.** That header is a secret for genuine
service-to-service callers (the future FIU backend, or any other backend integration) —
anyone can read it out of a browser's network tab or the bundled JS, which defeats its
purpose entirely the moment it's embedded client-side. This was found and fixed once
already (`frontend/src/services/api.ts` previously baked a default token into every
request); if it reappears, treat it as a regression, not a convenience.

This also means: once Phase 9's `ServiceAuthFilter` is actually enforced, requests coming
from the bundled frontend will need their own, separate authentication path (e.g. a
session/login mechanism scoped to browser use) rather than reusing the service token —
this is unbuilt and is not blocking anything through Phase 4, but don't paper over it by
quietly exempting the frontend's own origin from the service-token check either, since
that's spoofable and defeats the filter just as completely.

## Credentials
- No provider API key, database password, or shared secret is ever committed to the
  repository in any form — not in `application.yml`, not in a comment, not in a test
  fixture. All such values are environment variables with empty/placeholder defaults.
- `ai-gateway` is the **only** place provider API keys exist. If you find a provider
  credential referenced anywhere in the FIU backend after the Phase 10 migration
  (`.agents/rules` build-prompt phase), that's a bug — remove it.
- **Admin-managed generic plugin instances (`AiPluginInstance`) never store an API key
  in the database, including as a "temporary" convenience.** The `POST /v1/plugins/custom`
  and `PUT /v1/plugins/custom/{instanceKey}` endpoints must write the submitted API key
  directly to the secrets manager and persist only a reference (`api_key_secret_ref`) in
  the row. If this ever isn't true — e.g. someone adds a quick `apiKey` column to
  `ai_plugin_instance` to "get it working" — treat that as a security regression, not a
  shortcut.
- Any credential discovered committed in the two legacy zips' `application.properties`
  files is to be treated as already compromised. Do not reuse those values anywhere,
  including "temporarily."
- Logs must never contain full request/response bodies from provider calls if those
  bodies could contain the user's financial data — log metadata (provider, latency,
  token counts, status) instead of raw content.

## Tenant Data Isolation
- One tenant must never be able to see another tenant's data — sessions, usage logs,
  assigned plugin, or API key — under any circumstance. Every query that reads
  `tenant_session` or `ai_usage_log` on a tenant's behalf must be scoped by `tenant_id`,
  never left to return unfiltered results that happen to look right in a test with only
  one tenant seeded.
- Logs must never contain a full request/output payload from a `/v1/analyze*` call —
  those carry a bank's raw applicant/account data. Log metadata (tenant id, template,
  provider, latency, token counts, status) instead of the actual `data`/`output` content,
  the same principle applied elsewhere to provider call logging.
- Don't send more of a bank's submitted `data` into a prompt than the template actually
  needs — a template author should build its `systemPrompt` and expected input shape
  deliberately, not just forward whatever JSON arrives wholesale without thinking about
  what's actually relevant to the assessment being made.

## Fail Closed, Not Open
- If the active plugin's configuration is invalid or missing required credentials, the
  registry must refuse to activate it (see `architecture.md`) rather than silently
  falling through to an unconfigured adapter that will fail on first real use.
- If both primary and fallback providers fail, return a clear error to the caller —
  never fabricate a response or silently return an empty one to avoid surfacing the
  failure.
