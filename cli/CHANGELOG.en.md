# Changelog — @meteor.ia/cli

English notes from 0.9.0 on. The full history is in [CHANGELOG.md](CHANGELOG.md), in Spanish.

## 0.9.0 — 2026-12-28

### Fixed

- **`met items update --set field=value` no longer erases the item's other fields.** It only changes the keys you pass.
- `met items list` prints the items. It always said there were none.

### Added

- `met runs cancel <run_id>` cancels a run in progress. If it had already finished, it says so and exits without an error.
- `met runs list --status cancelled`.

### Changed

- `met run`, while streaming, recognizes a cancelled run: it says so and exits with code 1.
- It now depends on `@meteor.ia/sdk` `^0.20.0`.
