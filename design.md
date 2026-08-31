# Design — Technical Reference (Access AI B2B Decisioning API)

Concrete shapes: entities, API contracts, request flow. Update this file whenever the real
implementation diverges from what's written here — it should reflect the actual system.

## 1. Data Model

### `tenant`
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| name | varchar | bank name |
| api_key_lookup_id | varchar(32) unique indexed | URL-safe lookup ID (e.g. `tk_a1B2c3D4e5F6`) for single-candidate query |
| api_key_hash | varchar | one-way BCrypt hash of the secret portion — never the raw secret or full key |
| api_key_prefix | varchar(32) | lookup ID shown in admin UI so a key can be identified without ever re-showing the full value |
| assigned_plugin_id | varchar | e.g. `gemini`, `custom:groq-bankx` — resolved via `PluginRegistry` |
| status | varchar | `ACTIVE` \| `SUSPENDED` |
| created_at / updated_at | timestamptz | |

### `prompt_template`
| Column | Type | Notes |
|---|---|---|
| id | int PK | stable, referenceable number (1 = LOAN_ELIGIBILITY, 2 = CASHFLOW_ANALYSIS, ...) |
| code | varchar unique | e.g. `LOAN_ELIGIBILITY` |
| system_prompt | text | instructs the model to respond in a specific JSON shape |
| enabled | boolean | |
| created_at / updated_at | timestamptz | |

### `tenant_session`
One row per `/v1/analyze*` call — the full audit record.
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| tenant_id | UUID | |
| prompt_template_id | int | |
| input_data | text | serialized request `data` |
| output_data | text | raw model response text |
| is_parsed | boolean | whether `output_data` parsed as JSON |
| provider / model | varchar | actual provider used |
| input_tokens / output_tokens | bigint | |
| status | varchar | `success` \| `error` |
| error_message | text | nullable |
| created_at | timestamptz | |

### `ai_usage_log` (unchanged shape, now consistently tenant-tagged)
Same as before, with `tenant_id` populated on every row written by `/v1/analyze*` calls.

### `ai_provider_config`, `ai_plugin_instance`
Unchanged from the original plugin system design — global provider registry and
admin-managed generic plugin instances.

## 2. Auth

### `X-Api-Key` (banks → `/v1/analyze*`)
API key is structured as `{lookupId}.{secret}` (e.g. `tk_a1B2c3D4e5F6.k7L8m9N0...`).
`TenantApiKeyFilter` extracts `lookupId` before the dot, queries the single candidate tenant via
`tenantRepository.findByApiKeyLookupIdAndStatus(lookupId, ACTIVE)`, and performs a single
BCrypt check against `secret` and `tenant.api_key_hash`. Malformed keys without a dot delimiter
are rejected immediately (401) without a database lookup or hashing. On success, resolves the
`Tenant` onto the request (attribute key `TenantApiKeyFilter.TENANT_ATTRIBUTE`) for the
controller to read. 401 on unknown key or `status != ACTIVE`. Registered only on `/v1/analyze*` —
never on admin or plugin routes.

### `X-Service-Token` (admin console → everything else)
Unchanged `ServiceAuthFilter`, scoped to `/v1/admin/*`, `/v1/plugins*`, `/v1/config/*`.
Never accepted on `/v1/analyze*`.

## 3. `/v1/analyze*` Contracts

### Generic: `POST /v1/analyze`
```json
// Request
{ "promptId": 1, "data": { ...raw applicant/account JSON... } }

// Response
{
  "sessionId": "uuid",
  "output": { "eligible": true, "maxLoanAmount": 620000, "reasoning": "..." },
  "parsed": true,
  "provider": "gemini",
  "model": "gemini-1.5-flash",
  "inputTokens": 142,
  "outputTokens": 38,
  "totalTokens": 180
}
```
If the model's response doesn't parse as JSON, `parsed: false` and `output` is the raw
text — the bank always gets a 200 with *something* usable, never a hard failure just
because the model didn't format perfectly.

### Dedicated: `POST /v1/analyze/loan-eligibility`, `POST /v1/analyze/cashflow-analysis`
```json
// Request — no promptId, the endpoint implies it
{ "data": { ...raw applicant/account JSON... } }
```
Same response shape as the generic endpoint. Internally, both dedicated endpoints and the
generic one converge on the same `AnalyzeService.analyzeWithTemplate(...)` core — adding a
new dedicated endpoint for a new template is: seed the template, add one controller method
calling `analyzeService.analyzeByCode(tenant, "NEW_CODE", data)`. No other layer changes.

## 4. Admin Endpoints (unchanged from the plugin-system design, plus tenant CRUD)
- `POST /v1/admin/tenants` — create a tenant, returns the raw API key **once**.
- `GET /v1/admin/tenants` — list tenants; never returns the raw key or hash, only
  `apiKeyPrefix` and status.
- `PUT /v1/admin/tenants/{id}` — reassign plugin, change status.
- `GET/PUT /v1/plugins*`, `PUT /v1/config/active-plugin`, `POST /v1/plugins/{id}/test` —
  unchanged provider/plugin management.
- `GET /v1/plugins/custom` — full `AiPluginInstance` detail for the admin console's
  provider-instance management view (summary-only `GET /v1/plugins` doesn't carry enough
  detail for this).

## 5. Failure Handling
- Tenant's assigned plugin missing or unconfigured → fail loudly (`IllegalStateException`
  → mapped 4xx/5xx via `GlobalExceptionHandler`), never a silent fallback to a different
  plugin. A bank's calls must always go to what they're actually subscribed to, or fail
  clearly — never quietly answer from a different model than they're paying for.
- Adapter call fails (provider outage, timeout) → logged as an `error` `TenantSession` and
  `AiUsageLog` row, then surfaced as `AllProvidersFailedException` (502).
- Unknown `promptId`/`code`, or a disabled template → 400, distinct from a tenant auth
  failure (401) or a plugin configuration failure (409/502) — a bank integrating against
  this API should be able to tell these apart programmatically.
