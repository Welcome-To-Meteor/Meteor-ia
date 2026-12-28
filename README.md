# Meteor IA

**English** · [Español](README.es.md)

Build AI agents and business apps on WhatsApp, CRM and workflows. Your customers write on WhatsApp, an agent answers, and your team works in apps made for your company. Everything shares the same contacts, conversations and data.

> Not Meteor.js. Meteor IA is the platform at [meteor.com.co](https://meteor.com.co). Full docs: [developers.meteor.com.co/en](https://developers.meteor.com.co/en/).

## Pick your path

| You want to | Start here |
|---|---|
| **Build an app for your company** by asking Claude | [Apps](#build-an-app-by-asking-for-it) |
| **Run your account from an assistant** | [MCP server](#run-your-account-from-an-assistant) |
| **Send and receive WhatsApp from code** | [TypeScript and Python](#first-whatsapp-message-from-code) |
| **Connect your customers' numbers** to your SaaS | [For platforms](#for-platforms) |

## Build an app by asking for it

Tell Claude Code what your team needs: a petty cash log, a visits board, a reservations list. It builds the screens and the data on Meteor, tests the app on your computer and uploads it to a test account. **A person on your team approves it before it goes live.**

First create your test account in Meteor: **Empresa › Agregar app › Con tu asistente de IA › Ver cómo**. Then install the plugin:

```bash
claude plugin marketplace add Welcome-To-Meteor/meteor-ia
claude plugin install meteor-apps@meteor
```

Keep your company's account open in Meteor. Open Claude Code in an empty folder, type `/mcp`, sign in to `meteor-apps`, and ask:

> Use meteor-apps. Set up the starter template, "Novedades del equipo" (a team log). Test it, upload it to my test account and tell me what data it asks for.

- **What comes with it:** contacts, bookings, your own tables, files and workflows. No server or database to set up.
- **In your company's account:** reading lists and adding records always work. Searching, filtering, totals, changing, deleting, photos and workflows are enabled per account: ask Support. Recovering deleted records is not available there yet; it works in your test account.
- **What it cannot do yet:** there is no customer login and no in-app payments.
- **Availability:** enabled per account. If you do not see **Empresa › Agregar app** in Meteor, ask Support inside Meteor.

More: [`plugins/meteor-apps/`](plugins/meteor-apps/) (in Spanish).

## Run your account from an assistant

A remote MCP server for Claude, ChatGPT, GitHub Copilot, Codex, Cursor or your own agent. Nothing to install: sign in, review the permissions and approve.

| | |
|---|---|
| URL | `https://api.met.meteor.com.co/api/v1/mcp` |
| Transport | Streamable HTTP |
| Auth | OAuth 2.1 sign-in, or an API key with the `mcp:use` scope |

```bash
# Claude Code
claude mcp add --transport http --scope user met https://api.met.meteor.com.co/api/v1/mcp
claude mcp login met

# Codex
codex mcp add met --url https://api.met.meteor.com.co/api/v1/mcp
codex mcp login met

# GitHub Copilot in VS Code
code --add-mcp '{"name":"met","type":"http","url":"https://api.met.meteor.com.co/api/v1/mcp"}'
```

Try: "Show me the WhatsApp conversations waiting for a reply today and draft the answers."

Cursor, Claude Desktop, tools and permissions: [`mcp/`](mcp/) · [Guide](https://developers.meteor.com.co/mcp.html)

Prefer an API key and ready-made skills in Claude Code? Install the [`meteor`](plugins/meteor/) plugin: `claude plugin install meteor@meteor`.

## First WhatsApp message from code

1. Connect WhatsApp in Meteor (**Canales → WhatsApp**).
2. Create a live API key in **Ajustes → Desarrolladores**, with `contacts:write` and `channels:send`.
3. From your phone, write "hi" to your business number. WhatsApp only allows free text within 24 hours of the person's last message; after that you need an [approved template](https://developers.meteor.com.co/guias/plantillas-whatsapp.html).
4. Run it:

```ts
import Met from '@meteor.ia/sdk';               // npm install @meteor.ia/sdk

const met = new Met(process.env.MET_API_KEY!);
const contact = await met.contacts.create({ phone: '+573001234567', name: 'Me' });
await met.contacts.sendMessage(contact.id, 'Hello from Meteor IA 👋');
```

```python
import os
from meteor_ia import Met                       # pip install meteor-ia

met = Met(os.environ["MET_API_KEY"])
contact = met.contacts.create(phone="+573001234567", name="Me")
met.contacts.send_message(contact["id"], "Hello from Meteor IA 👋")
```

If the 24-hour window is closed, the API answers `409` with `code: "service_window_closed"`. Full examples: [TypeScript](typescript/examples/primer-mensaje.ts) · [Python](python/examples/primer_mensaje.py).

## For platforms

Building a SaaS on WhatsApp? Meteor IA creates a workspace for each customer and gives you a link to connect their number. An embeddable inbox is in pilot. [WhatsApp for platforms](https://developers.meteor.com.co/guias/whatsapp-para-plataformas.html) · [Provisioning](https://developers.meteor.com.co/guias/aprovisionamiento.html)

## What is in here

| Folder | What it is |
|---|---|
| [`plugins/meteor-apps/`](plugins/meteor-apps/) | Claude Code plugin to build apps on Meteor |
| [`plugins/meteor/`](plugins/meteor/) | Claude Code plugin to use your account, the API and Meteor Studio |
| [`typescript/`](typescript/) | [`@meteor.ia/sdk`](https://www.npmjs.com/package/@meteor.ia/sdk), examples and the OpenAPI contract |
| [`python/`](python/) | [`meteor-ia`](https://pypi.org/project/meteor-ia/) and examples |
| [`cli/`](cli/) | [`@meteor.ia/cli`](https://www.npmjs.com/package/@meteor.ia/cli) |
| [`mcp/`](mcp/) | The remote MCP server: tools and setup |

**For AI agents:** [`llms.txt`](https://developers.meteor.com.co/llms.txt) · [`llms-full.txt`](https://developers.meteor.com.co/llms-full.txt) · [OpenAPI](typescript/openapi.public.json) · [`typescript/AGENTS.md`](typescript/AGENTS.md) · [`meteor-api` skill](plugins/meteor/skills/meteor-api/SKILL.md) (copy that folder into `.agents/skills/` for Cursor, Codex and others)

This is a read-only mirror. Found a problem? Open an [issue](https://github.com/Welcome-To-Meteor/meteor-ia/issues). [MIT](LICENSE) license.
