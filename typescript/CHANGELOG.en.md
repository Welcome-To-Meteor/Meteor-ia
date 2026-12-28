# Changelog

English notes for `@meteor.ia/sdk`, from 0.20.0 on. The full history is in [CHANGELOG.md](CHANGELOG.md), in Spanish.

## 0.20.0 — 2026-12-28

The minor number goes up because there are new features and some types change. If you pinned `^0.19.0` you will not get
it on its own. No method was removed.

### Check your code

- **`met.items.list()` returns `{ data, has_more, total }`**, as its type said. Up to 0.19.0 you got the bare array: read
  `.data`. It also takes `filter`, `sort`, `status` and `page`.
- **`met.items.search()` returns `ItemSearchResultDto[]`** (`id`, `name` and the collection), which is what always
  arrived. For the values, call `retrieve(id)`.
- **`met.items.create()` requires `data` in its types**: `create(12, { data: { name: 'Ana' } })`.
- **A run can end as `cancelled`.** `RunStatus`, `RunEventType` and `RUN_TERMINAL_STATUSES` include it, and `runs.wait()`
  returns with it.
- **A `POST` without an `Idempotency-Key` is only retried on a `429`.** On a timeout, a dropped connection or a 5xx you get
  the error, because the server may have processed it.
- **`met.runs.create()` waits up to 15 minutes**, not 60 seconds, unless you set a `timeout`. Node's `fetch` gives up after
  5 minutes without a response: when that happens the SDK follows the same run with `GET /runs/{id}`. That needs
  `runs:read` on the key; without it, or with `maxRetries: 0`, you get the error.
- `RunAttachment.url` is now optional, and `RunCapabilities.tool_policies` goes from `['none']` to
  `Array<'none' | 'cotizador'>`.
- `flow_id` is now optional in `CreateBroadcastParams`, and `delivered_count` and `undelivered_count` can be `null`.

### Added

- **Runs:** `runs.cancel(id)`; `runs.capabilities()` returns `effective`, what your account and key can use right now;
  repeating `runs.stream(params, { idempotencyKey })` with the same key returns the saved result; attachments in `base64`;
  `tool_policy: 'cotizador'`; `MetError.runId` on a 409 `idempotency_in_progress`; and `runs.wait(id, { workspaceId })`.
- **Test conversations:** `met.testConversations` tries a Met as if a customer wrote to it. Functions really run and each
  message uses Energy.
- **Scheduling:** resources, event types, availability, overrides and blocks from `met.agenda`.
- **History:** versions of a Met's configuration (`agents.listConfigVersions()`) and of a flow (`flows.listVersions()`),
  and restoring one.
- **Private files and sites:** `sites.setVisibility()`, `sites.createSignedLink()` and `contacts.uploadAttachment()`.
- **Broadcasts** with an approved template and no flow, and how many people each one reached.
- **Studio:** styles, voice with word timings (uses Energy) and importing a video.
- **Conversations and account:** closing reasons, chat settings, tag colors and a Met's audio replies.
- **Webhooks:** `webhooks.update()` accepts `contact_sync`.
- **For platforms and partners:** charges per run (`partner.energy.executions()`), accounts created with their connectors,
  `workspaces.createEntryLink()`, `workspaces.activateWhatsappLine()`, the `partner.account.energy_low` event and
  `onCancelled` in `connectWhatsapp()`.

### Fixed

- `met.items.iterate()` walks the whole collection; it used to fail. `iterateSearch()` no longer stops at 50 results.
- `met.items.uploadThumbnail()` no longer responds 400.

### Deprecated

- `RunAttachment.kind: 'document'`. Use `pdf` or `file`.
