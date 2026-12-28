# Contributing

## Incremental workflow

1. Select one acceptance scenario from the specification or `docs/BACKLOG.md`.
2. Write a short implementation note when the change crosses a module boundary.
3. Add or adjust a failing test at the lowest useful layer.
4. Implement the smallest end-to-end slice; avoid speculative abstractions.
5. Run `pnpm check` and `pnpm format:check`.
6. Update an ADR, API contract, runbook, or threat model when its assumptions change.

Use conventional commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`). Pull requests should state the user outcome, risks, evidence of verification, migrations/rollback, and follow-up work. Keep feature flags off by default until their release gate passes.

## Definition of done

- Acceptance behaviour is covered by tests, including failure paths.
- Untrusted input is schema-validated and output contains no unauthorised content.
- Accessibility and responsive behaviour are checked for UI changes.
- Database changes are forward-compatible and include rollback/repair notes.
- Logs contain correlation identifiers but no unnecessary content or personal data.
- Documentation describes changed operational or editorial behaviour.

Never use live publisher content in deterministic tests. Use fictional or explicitly rights-cleared fixtures.

Start with [local onboarding](docs/development/GETTING-STARTED.md) and use the [PR checklist](.github/pull_request_template.md).
