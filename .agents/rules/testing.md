---
trigger: always_on
---

# Testing Rules — This Project

## Manual Verification Gate — Required Before Marking Any Phase Done
Automated tests the agent writes and runs itself are necessary but never sufficient to
close out a phase. **A phase is not Done until the person running this project has
personally executed a set of manual verification steps against the real, running
application and confirmed the real output — not until the agent's own test suite passes.**

When a phase's automated tests pass, the agent must stop and do the following, in order,
instead of marking the phase complete on its own:

1. **Produce a short, concrete Manual Verification checklist** — real commands to run
   against the actual running service (e.g. `curl` calls, starting the app and hitting an
   endpoint, checking a specific log line, opening a specific page in a browser), not a
   description of what the automated tests already covered. Each step states what to run
   and what a correct result looks like in plain terms (status code, response shape, a
   specific field value) so it's obvious whether it passed or failed without guessing.
2. **Ask the person to run those steps themselves and report back**, rather than assuming
   silence means success. Do not proceed to the next phase's build prompt until this
   confirmation is given.
3. **Only then** update `phases.md`'s Status column and `memory.md`'s Completed section —
   and when doing so, note that manual verification was performed, not just that automated
   tests passed.

This applies to every phase, not just ones that feel risky. The point isn't distrust of
the agent's automated tests — it's that a test the agent both writes and grades is not
independent verification, no matter how well-intentioned, and the person building this
project is the one who needs to actually trust that each phase works before the next one
is built on top of it.

## Real Behavior, Not Rigged Output
A test — or worse, an ad hoc "verification script" written just to demonstrate a phase is
done — must never fabricate or hardcode the "success" result independently of the real
code path it claims to verify. Concretely:
- If a phase's acceptance criteria is about a *real* integration (e.g. Phase 2's real
  provider adapters, Phase 4's generic plugin actually calling a real or sandboxed
  endpoint), a test that only exercises `MockAdapter` or a mocked HTTP client does **not**
  satisfy that phase's manual verification step, even if useful as an automated unit test.
  The manual verification for that phase must include at least one real call through the
  real path.
- Never write a one-off script whose "expected output" is a string literal chosen to match
  whatever the agent already decided the answer should be, rather than a value derived by
  actually running the code and observing what comes back. If a demo/verification script
  prints a result, that result must come from the real call it just made — not from a
  precomputed value sitting next to it.
- If the agent finds itself about to write a test double, mock, or fixture for the exact
  component a phase's acceptance criteria is meant to prove works, stop and either use a
  real (or realistic sandboxed) call for that specific check, or flag explicitly to the
  person that this particular criterion can only be partially automated and needs a manual
  check — don't quietly substitute a mock and call the criterion satisfied.

## Manual Test Harnesses Never Live in `src/main/java`
A dev-only harness (a `main()` method used to poke at a component manually, a scratch
exploration class) is fine to have, but it must live in `src/test/java` or a clearly
separate `tools/`/`scripts/` location excluded from the packaged artifact — never in
`src/main/java`, where it ships inside the production jar.

**Found during this review, fix it:** `ContextTestApp.java` currently sits in
`src/main/java/com/unacores/aigateway/` — a hardcoded-questions manual harness for the
extraction/prompt pipeline, shipping in the main source tree. Move it to
`src/test/java` (as a proper `@Test`-annotated class, or at minimum a manual-run utility
under `src/test/`) or delete it. This is the same category of problem as the hardcoded
local-file bypass already banned in `source-provenance.md` — dev/test-only shortcuts do
not belong in production source, however useful they were while building.

## Zero Real Credentials Required (for the automated suite)
The full **automated** test suite must run with no real provider API keys and no live
network calls. The `MockAdapter` exists specifically so `PluginRegistry`,
`AnalyzeService`, and every `/v1/analyze*` endpoint can all be exercised end-to-end in
CI without touching OpenAI, Gemini, or a local model server. Use an in-memory database (H2
in PostgreSQL-compatibility mode) for integration tests rather than requiring a live
Postgres instance. This is about what CI runs automatically — it does not replace the
manual verification gate above, which is expected to use real credentials/endpoints where
the phase being verified is actually about a real integration.

## What Needs Coverage
- Every `LlmProviderAdapter`'s `isConfigured()` logic (true when credentials are present,
  false when they aren't).
- `PluginRegistry`: switching the active plugin persists and is immediately reflected;
  activating an unconfigured plugin is rejected; fallback resolution returns the correct
  adapter.
- `AnalyzeService`: a tenant's call routes to *their* assigned plugin, not any global
  active one; a missing/unconfigured assigned plugin fails loudly, never silently
  substitutes; a successful call produces both a `TenantSession` and a matching
  `AiUsageLog` row tagged with `tenant_id`; an unparseable model response still returns
  200 with `parsed: false`, not a hard failure.
- Both auth filters: requests to `/v1/analyze*` without a valid `X-Api-Key` are rejected;
  requests to `/v1/admin/*`/`/v1/plugins*` without a valid `X-Service-Token` are rejected;
  `/health` remains open in both cases; a bank's `X-Api-Key` does not work on admin routes
  and `X-Service-Token` does not work on `/v1/analyze*`.

## Phase-Gate Discipline
When work is being done in phases (see `architecture.md`), each phase's own automated
tests must pass **and** its Manual Verification checklist must be run and confirmed by the
person building this project (see the gate above) before starting the next phase. A phase
whose tests pass but hasn't been manually confirmed isn't "mostly done" — treat it as
blocking, exactly like a failing test.

## Test Quality
- A test that only asserts "no exception was thrown" is not sufficient — assert the
  actual returned values/state match what's expected.
- Bug fixes include a regression test that fails on the pre-fix code and passes after.
- Never present a mocked or self-graded result as if it were the outcome of manual
  verification — if the agent ran something itself, say so plainly; don't let it read as
  if the person confirmed it when they didn't.