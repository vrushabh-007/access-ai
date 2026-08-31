# PRD — Access AI: Multi-Tenant AI Decisioning API

*(Working name — swap every "Access AI" below with a find-replace if you land on something
else; nothing in the design depends on the name.)*

## 1. Problem
Banks need AI-backed answers to specific, structured financial questions — "is this
applicant loan-eligible," "what does this account's cash flow look like" — without each
one having to integrate with, manage, and pay for their own relationship with an LLM
provider. They also don't want to be locked into whichever provider they picked on day one.

## 2. What This Is
A standalone API that any bank can call directly, authenticated with its own API key, to
run a fixed, well-defined financial analysis prompt against raw applicant/account data and
get a structured JSON answer back. The bank never talks to OpenAI/Gemini/anyone directly —
they talk to this API, and the operator (you) controls which model actually answers behind
the scenes, per bank, swappable without the bank noticing or changing anything on their end.

## 3. Non-Goals
- This is not a chat product. There is no conversational interface, no multi-turn context,
  no end-user-facing UI for the banks' own customers. Every call is one request, one
  structured response.
- Not tied to any single bank's internal systems, consent flow, or statement-upload
  pipeline — those are a different product's concern, not this API's.
- Not an open marketplace of prompts a bank can author themselves (yet) — the operator
  defines and manages the fixed set of available templates.

## 4. Users

### Bank (Tenant) — the API consumer
- Is issued an API key when onboarded.
- Is assigned a specific AI model/provider by the operator (their "subscription").
- Calls one or more of the fixed-template endpoints (e.g. `/v1/analyze/loan-eligibility`)
  with raw applicant data, gets a structured result back.
- Has no visibility into or control over which underlying model answers their calls, nor
  any other bank's data, usage, or configuration.

### Operator (Admin) — you
- Onboards banks: creates a tenant, assigns its model, issues its API key.
- Manages the pool of available AI providers (built-in adapters, plus admin-added
  OpenAI-compatible providers with no code deploy).
- Manages the fixed set of prompt templates available to banks.
- Sees usage and cost per tenant, per template, per provider.
- Can suspend a tenant, reassign its model, or rotate its key.

## 5. Key Requirements
- **Per-template dedicated endpoints.** Each fixed use case (loan eligibility, cash flow
  analysis, and any future ones) gets its own documented, stable route
  (`/v1/analyze/loan-eligibility`, `/v1/analyze/cashflow-analysis`) so a bank's integration
  doesn't need to know an internal numeric template ID. A generic `/v1/analyze
  {promptId, data}` also exists for anything without a dedicated route yet.
- **Structured, not conversational, output.** Every template's prompt is written to demand
  JSON back; the API attempts to parse the model's response and returns structured `output`
  with a `parsed: true/false` flag, never leaving the bank to parse free text themselves.
- **Per-tenant model assignment, admin-controlled.** A tenant's calls always route to
  *their* assigned model — this is a business/billing relationship (what they're
  subscribed to), not something the tenant selects per call.
- **Interchangeable providers underneath, invisible to tenants.** The operator can swap
  which real provider powers a given tenant's assigned "model" without the tenant's
  integration changing at all — same principle as the underlying plugin system, now applied
  per-tenant instead of globally.
- **Adding a new provider is usually a config action.** Any provider speaking a common REST
  shape (OpenAI-compatible especially) can be added by the operator through the admin API,
  no code deploy required.
- **Full audit trail per call.** Every `/v1/analyze*` call is logged: which tenant, which
  template, what was sent, what came back, whether it parsed, token counts, and cost.
- **Tenant isolation is absolute.** No tenant can see another tenant's data, usage, keys, or
  configuration, under any circumstance.

## 6. Success Criteria
- A new bank can be onboarded (tenant created, model assigned, key issued) and make a
  successful `/v1/analyze/loan-eligibility` call within minutes, with no code changes to
  this API.
- Swapping a tenant's assigned model requires zero changes on the bank's side and zero
  downtime.
- Every dollar/rupee of cost is traceable to a specific tenant, template, and call.
- Adding a new fixed-template endpoint (e.g. `/v1/analyze/fraud-risk`) requires no changes
  to the tenant auth, plugin, or logging layers — only a new template + a new thin
  controller method, following the existing pattern.

## 7. Open Questions
- Should banks eventually be able to see their own usage/cost via a self-service view, or
  does the operator handle billing entirely out-of-band? Not required for launch.
- Is there a future need for a bank to bring their own API key for a provider (rather than
  using the operator's), e.g. for data residency or cost reasons? Flagged, not designed for
  yet.
