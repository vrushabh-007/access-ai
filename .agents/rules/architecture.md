# Architecture Rules — AI Gateway + FIU-Unacores-V2 Integration

## The Big Rule
All AI-provider logic lives in exactly one place: the standalone `ai-gateway` service.
The FIU backend (`FIU-Unacores-V2`), or any other future caller, never imports a provider
SDK, never holds a provider API key, and never branches on provider name. It only ever
calls `ai-gateway`'s HTTP API. If you find yourself about to add an `if (provider ==
"openai")` anywhere outside `ai-gateway`, stop — that logic belongs in a new
`LlmProviderAdapter` implementation instead.

## Service Boundaries
- `ai-gateway` is the whole system now — the plugin registry, all provider adapters, the
  active/fallback plugin config, per-call token usage and cost logging, tenant management,
  and every `/v1/analyze*` endpoint. There is no longer a separate "main backend" this
  service defers to.
- If a future consumer-facing product needs to sit in front of this API (e.g. a bank's own
  customer portal), it integrates as a tenant like any other caller — it does not get
  special-cased internal access the way the old FIU backend once did.
- All communication is over `ai-gateway`'s documented HTTP contract (`/v1/analyze`,
  `/v1/analyze/{template}`, `/v1/plugins`, `/v1/config/active-plugin`,
  `/v1/plugins/{id}/test`, `/v1/admin/tenants`, `/health`).

## The Plugin Pattern
- Every provider (OpenAI, Gemini, a local model, any future addition) implements the
  `LlmProviderAdapter` interface and registers as a Spring bean — nothing else in the
  codebase changes when a new provider is added.
- The **active** provider and its **fallback** are rows in a database table
  (`ai_provider_config`), not `@Value`-injected static config. Switching providers is a
  config write, resolved at call time — it never requires a redeploy.
- A plugin can only become "active" if `isConfigured()` returns true (it has the
  credentials/URL it needs). Never allow an unconfigured plugin to be selected.

## Two Tiers of Provider Addition
- **Built-in adapters** (`mock`, `openai`, `gemini`, `llama`) are Spring beans implementing
  `LlmProviderAdapter` directly. Reserve this tier for providers with a genuinely unusual
  protocol that doesn't fit the generic plugin's supported request formats.
- **Generic plugin instances** (`custom:{instanceKey}`, backed by `AiPluginInstance` rows
  and served by the single `GenericHttpAdapter`) are the default path for any new provider
  that speaks `OPENAI_CHAT_COMPLETIONS` or can be described via `CUSTOM_JSON_PATH`. Before
  writing a new built-in adapter class, check whether the generic plugin already covers
  the provider — most do.
- Both tiers are indistinguishable to `/v1/analyze*` callers and to `PluginRegistry` resolution
  — never special-case `custom:` plugin ids anywhere outside the registry's loading logic.

## Fallback Behavior
- On a primary-provider failure, attempt the configured fallback exactly once. If both
  fail, raise a clear "all providers failed" error — do not retry indefinitely, and do not
  silently return an empty or fabricated response.
- Every attempt (success or failure, primary or fallback) gets its own usage-log row.

## Tenant-Scoped Resolution, Not Global-Only
- A `/v1/analyze*` call always resolves the adapter via the *calling tenant's*
  `assignedPluginId`, never the global "active" plugin — those are two different
  resolution paths in `PluginRegistry` and must stay that way. The global active plugin
  still matters for admin test-connection calls and as the seed default, but a bank's
  calls must always go through their own subscription.

## Phase-Gate Discipline
- When building or extending this system in phases, do not start a later phase until the
  current phase's automated tests pass **and** the person building this project has
  manually verified it against the real running application — see the Manual
  Verification Gate in `.agents/rules/testing.md`. Later phases assume earlier ones
  actually work, not just that the files exist or that the agent's own tests report green.
