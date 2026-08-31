# Coding Standards — This Project

These extend, not replace, the global rules in `~/.gemini/gemini.md`.

## Stack
- Java 17, Spring Boot 3.2.5, Maven.
- Lombok is used throughout (`@Data`, `@Builder`, `@NoArgsConstructor`/`@AllArgsConstructor`
  on DTOs and entities; `@RequiredArgsConstructor` for constructor injection in services and
  controllers). Prefer it over hand-written boilerplate to stay consistent with the rest of
  the codebase.
- `WebClient` (reactive) for outbound HTTP calls to provider APIs, not `RestTemplate`.

## Package Structure (`ai-gateway`)
```
com.unacores.aigateway/
  config/       - @ConfigurationProperties classes, WebClient beans
  security/     - service-to-service auth filter, tenant API key filter, security config
  provider/     - LlmProviderAdapter contract, normalized response/manifest types
  provider/impl/- one adapter class per provider
  registry/     - PluginRegistry (DB-backed active/fallback resolution, per-tenant lookup)
  entity/       - JPA entities (Tenant, PromptTemplate, TenantSession, AiPluginInstance, ...)
  repository/   - Spring Data repositories
  dto/          - request/response DTOs for the REST API
  service/      - AnalyzeService, PluginInstanceService, TenantService, cost calculation
  controller/   - REST controllers
  exception/    - custom exceptions + global exception handler
```
New code goes in the package matching its responsibility above — don't add a new
top-level package without a clear reason a reviewer would agree with.

## Provider Adapters
- Every adapter implements `LlmProviderAdapter` fully, including a real
  `isConfigured()` check — never return `true` unconditionally unless the adapter
  genuinely needs no configuration (as `MockAdapter` does, by design).
- Before writing a new built-in adapter class for a provider, check whether it fits
  `GenericHttpAdapter`'s `OPENAI_CHAT_COMPLETIONS` or `CUSTOM_JSON_PATH` request formats
  (see `design.md` §7). Most new providers should be added as an `AiPluginInstance` row
  via the admin API, not a new Java class.
- `GenericHttpAdapter` itself is the one exception to "an adapter has fixed behavior" —
  its behavior is parameterized entirely by the `AiPluginInstance` it was constructed
  from. Keep this parameterization inside the adapter/registry loading logic; never let
  `AnalyzeService` or any controller branch on whether a plugin id starts with
  `custom:`.
- Normalize token usage into `LlmAdapterResponse` even when the provider's native
  response doesn't cleanly map — fall back to `TokenEstimator` rather than leaving a
  token count as zero or null.
- Network calls to providers use the timeouts configured via
  `@ConfigurationProperties` — never a hardcoded timeout buried in adapter code.

## Entities & Cost Calculation
- `AiUsageLog` rows are written for every `/v1/analyze*` attempt, success or failure,
  tagged with `tenant_id`.
- Cost is always computed from the `AiProviderConfig` pricing snapshot **read at the
  start of that specific call**, never from a fresh lookup after the fact — this keeps
  historical billing figures correct even if pricing changes later.
- Usage-logging failures must be caught and logged, never allowed to propagate and break
  the actual response returned to the calling tenant.

## DTOs vs Entities
- Never expose a JPA entity directly from a controller. Every endpoint has its own
  request/response DTO, even when the shape looks identical today — they will diverge.

## Error Handling
- Exceptions map to specific HTTP statuses via the global exception handler (see
  `architecture.md` for the fallback-failure contract). Don't let a raw stack trace or
  internal exception message reach the caller in a 500 response body.
