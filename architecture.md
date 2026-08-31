# Architecture — Access AI Multi-Tenant AI Decisioning API

## 1. What This System Is Now
One standalone Spring Boot service (`ai-gateway`) that is the entire product — not a
component feeding a separate FIU backend. It owns tenant management, the plugin/provider
system, the fixed prompt templates, and every `/v1/analyze*` endpoint banks call. The
frontend is served from the same deployable (static export, see §5) and is purely an
admin/operator console — it is not a bank-facing product surface; banks only ever touch
the API.

```
                    Bank A                Bank B                 Admin Console
              (X-Api-Key auth)      (X-Api-Key auth)         (X-Service-Token auth,
                    |                     |                   served from this app too)
                    |                     |                            |
                    v                     v                            v
        =====================================================================
                              ai-gateway (single service)
         TenantApiKeyFilter (banks) | ServiceAuthFilter (admin) - kept separate
         --------------------------------------------------------------------
         Tenant resolution -> PromptTemplate lookup -> PluginRegistry ->
         adapter call -> JSON-parse attempt -> TenantSession + AiUsageLog
        =====================================================================
                                      |
                                      v
                    PostgreSQL: tenant, prompt_template, tenant_session,
                    ai_usage_log, ai_provider_config, ai_plugin_instance
```

## 2. Request Flow: A Bank Calling `/v1/analyze/loan-eligibility`
1. Bank sends `POST /v1/analyze/loan-eligibility` with `X-Api-Key` and raw applicant JSON.
2. `TenantApiKeyFilter` resolves the key against `tenant.api_key_hash` (hashed comparison,
   never plaintext), rejects with 401 if unknown or the tenant's `status != ACTIVE`.
3. `AnalyzeController` resolves the `Tenant` from the request, calls
   `AnalyzeService.analyzeByCode(tenant, "LOAN_ELIGIBILITY", data)`.
4. `AnalyzeService` looks up the `PromptTemplate` by code, resolves the adapter via
   `pluginRegistry.get(tenant.getAssignedPluginId())` — **the tenant's assigned plugin, not
   any global "active" plugin** — and fails loudly (not silently) if that plugin is missing
   or unconfigured.
5. Builds the prompt from the template's `systemPrompt` + serialized `data`, calls the
   adapter, attempts to parse the response as JSON.
6. Persists a `TenantSession` (full audit record: input, output, parsed flag, provider,
   tokens) and an `AiUsageLog` row tagged with `tenant_id` for cost attribution.
7. Returns `{output, parsed, provider, model, inputTokens, outputTokens}` to the bank.

## 3. Two Separate Auth Systems, Deliberately Not Merged
- **`X-Api-Key` / `TenantApiKeyFilter`** — for banks calling `/v1/analyze*`. Scoped
  strictly to that path family.
- **`X-Service-Token` / `ServiceAuthFilter`** — for the admin console calling
  `/v1/admin/tenants*`, `/v1/plugins*`, `/v1/config/*`. Scoped strictly to those.

A bank must never be able to reach admin routes with its key, and the admin token must
never work on `/v1/analyze*` — these are different trust boundaries (external, semi-trusted
paying customers vs. the operator) and must never share a credential or a filter.

## 4. The Plugin System (Unchanged in Principle, Now Tenant-Scoped)
Everything from the original plugin registry design still holds: a common
`LlmProviderAdapter` contract, built-in adapters (`mock`, `openai`, `gemini`, `groq`,
`llama`) as fixed Spring beans, and admin-managed `AiPluginInstance` rows served by one
`GenericHttpAdapter` for any OpenAI-compatible provider — addable with no code deploy.

**What's new:** resolution is no longer just "the one global active plugin." Two paths
now exist side by side:
- `PluginRegistry.getActiveAdapter()` — the global default, still used for admin
  test-connection calls and anywhere a single system-wide default makes sense.
- `PluginRegistry.getAdapter(tenant.getAssignedPluginId())` — resolves a *specific*
  tenant's subscribed plugin, used by every `/v1/analyze*` call. Same registry, same
  validation rules (must be installed and configured), just resolved per-tenant instead of
  globally.

## 5. Frontend Hosting (Unchanged)
Still a Next.js static export served directly by `ai-gateway` from
`src/main/resources/static/` — see the original mechanics doc for the resolver details.
What changed is *content*, not mechanism: the chat UI and Vishleshan-related pages are
gone; what remains and grows is the admin console — plugin/provider management, tenant
management, usage/billing views, and API documentation for banks integrating with
`/v1/analyze*`.

## 6. Data Ownership
| Concern | Owner |
|---|---|
| Tenant identity, API keys, assigned plugin | `tenant` table, `ai-gateway` |
| Fixed prompt templates | `prompt_template` table, `ai-gateway` |
| Per-call audit trail | `tenant_session` table, `ai-gateway` |
| Cost/token accounting | `ai_usage_log` table, tagged with `tenant_id` |
| Provider config (built-in + generic instances) | `ai_provider_config`, `ai_plugin_instance` |

There is no longer a separate "main backend" in this architecture — `ai-gateway` is the
whole system. If a future need arises to front it with a separate consumer-facing product
(e.g. a bank's own portal), that product would be a new tenant-equivalent caller of this
same API, not a special-cased internal service the way the old FIU backend was.

## 7. What Was Deliberately Removed
Conversational chat, Vishleshan-JSON context extraction (`AnalyticsContext`,
`AnalyticsContextBuilder`, the old chat-oriented `PromptBuilder`), question classification,
and conversation/message persistence. These existed to support a different product (a
single bank's own customer-facing chat interface) that this system no longer builds. If a
future product needs that capability again, it should be evaluated fresh against whether it
belongs in this service at all, rather than resurrected wholesale — the two products had
genuinely different shapes (one conversational and single-tenant, one transactional and
multi-tenant), and conflating them again would reintroduce the coupling this removal fixed.
