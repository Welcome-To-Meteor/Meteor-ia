# Changelog — meteor-ia

English notes from 0.9.0 on. The full history is in [CHANGELOG.md](CHANGELOG.md), in Spanish.

## 0.9.0 — 2026-12-28

The minor number goes up because there are new features and `items.list()` changes what it returns. No method was removed.

### Check your code

- **`items.list()` returns `{"data", "has_more", "total"}`.** You used to get the bare list: read `["data"]`. It also takes
  `filter`, `sort`, `status` and `page`.
- **A run can end as `cancelled`**, and `runs.wait()` returns with it.
- **A `POST` without an `Idempotency-Key` is only retried on a `429`.** Otherwise you get the error, because the server may
  have processed it.
- **`runs.create()` waits up to 15 minutes**, not 60 seconds, unless you set a `timeout`.

### Added

- `runs.cancel()`, `test_conversations`, and creating resources, event types, availability and blocks in `agenda`.
- Versions of a Met's configuration and of a flow, and restoring one.
- Private sites and files: `sites.set_visibility()`, `sites.create_signed_link()` and `contacts.upload_attachment()`.
- Studio styles, voice with word timings (uses Energy) and importing a video.
- Closing reasons, chat settings and tag colors.
- For platforms and partners: `workspaces.create(..., case=, connectors=)`, `partner.energy.executions()`, `workspaces.create_entry_link()`,
  `workspaces.activate_whatsapp_line()` and `workspaces.set_partner_connector_secret()`.

### Fixed

- `items.iterate()` walks every item; it used to return none without warning. `items.iterate_search()` no longer stops at 50
  results, and `items.upload_thumbnail()` no longer responds 400.
