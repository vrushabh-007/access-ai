# Rules — Index

This file is the entry point. The enforceable rule set lives in `.agents/rules/` as
focused files, loaded as standing context by the agent working on this repo. Global,
cross-project standards (line length, naming, git hygiene) live outside this repo in
`~/.gemini/gemini.md` and are not repeated here.

## Full Rule Set
- `.agents/rules/architecture.md` — service boundaries, the plugin pattern, fallback
  behavior, phase-gate discipline.
- `.agents/rules/coding-standards.md` — package layout, Lombok/WebClient conventions,
  DTO-vs-entity rules for this specific stack.
- `.agents/rules/security.md` — service-to-service auth, tenant API key handling,
  credential handling, fail-closed behavior.
- `.agents/rules/testing.md` — required coverage, the zero-real-credentials requirement
  for the automated suite, and the manual verification gate every phase must pass through.

## The Rules That Must Never Be Broken (quick reference)
If nothing else is read, these five must hold at all times:

1. **One AI entry point per caller type.** Banks call `/v1/analyze` or a dedicated
   `/v1/analyze/{template}` route, authenticated by `X-Api-Key`. The admin console calls
   `/v1/admin/*` and `/v1/plugins*`, authenticated by `X-Service-Token`. No other code path
   calls a provider directly, anywhere, ever — and these two auth mechanisms are never
   accepted on each other's routes.
2. **A tenant's call always routes to their assigned plugin, or fails loudly.** Never a
   silent fallback to a different model — a bank must get what they're subscribed to, or a
   clear error, never a quietly-substituted answer from something else.
3. **No credentials committed anywhere.** Ever. Including "temporary" placeholders copied
   from the old `application.properties` files — those are already compromised; don't
   reuse the values.
4. **No hardcoded environment-specific bypasses** (e.g. a local test-file path swapped in
   for real data) in any production code path.
5. **A phase's automated tests pass, AND its manual verification checklist is run and
   confirmed by the person building this project, before the next phase starts.** The
   agent's own tests passing is not, by itself, enough to call a phase done — see
   `.agents/rules/testing.md`.

## Precedence
If a rule here or in `.agents/rules/` ever conflicts with an explicit instruction in the
current task, the rule wins unless the person giving the instruction explicitly
acknowledges they're overriding it. If a conflict is found between two rule files, flag it
rather than silently picking one.
