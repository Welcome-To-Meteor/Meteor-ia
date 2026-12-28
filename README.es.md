# Meteor IA

[English](README.md) · **Español**

Crea agentes de IA y apps para tu empresa sobre WhatsApp, CRM y flujos. Tus clientes escriben por WhatsApp, un agente responde y tu equipo trabaja en apps hechas a su medida. Todo comparte los mismos contactos, conversaciones y datos.

> No es Meteor.js. Meteor IA es la plataforma de [meteor.com.co](https://meteor.com.co). Documentación completa: [developers.meteor.com.co](https://developers.meteor.com.co).

## Escoge por dónde empezar

| Quieres | Empieza aquí |
|---|---|
| **Crear una app para tu empresa** pidiéndosela a Claude | [Apps](#crea-una-app-pidiéndola) |
| **Manejar tu cuenta desde un asistente** | [Servidor MCP](#maneja-tu-cuenta-desde-un-asistente) |
| **Enviar y recibir WhatsApp desde código** | [TypeScript y Python](#primer-mensaje-de-whatsapp-desde-código) |
| **Conectar los números de tus clientes** a tu SaaS | [Para plataformas](#para-plataformas) |

## Crea una app pidiéndola

Dile a Claude Code qué necesita tu equipo: una caja menor, un tablero de visitas, una lista de reservas. Arma las pantallas y los datos sobre Meteor, prueba la app en tu computador y la sube a una cuenta de prueba. **Una persona de tu equipo la aprueba antes de que quede en línea.**

Primero crea tu cuenta de prueba en Meteor: **Empresa › Agregar app › Con tu asistente de IA › Ver cómo**. Después instala el plugin:

```bash
claude plugin marketplace add Welcome-To-Meteor/meteor-ia
claude plugin install meteor-apps@meteor
```

Deja abierta en Meteor la cuenta de tu empresa. Abre Claude Code en una carpeta vacía, escribe `/mcp`, inicia sesión en `meteor-apps` y pide:

> Usa meteor-apps. Arma la plantilla básica, «Novedades del equipo». Pruébala, súbela a mi cuenta de prueba y dime qué datos pide.

- **Lo que ya trae:** contactos, reservas, tus propias tablas, archivos y flujos. Sin servidor ni base de datos que montar.
- **En la cuenta de tu empresa:** leer listas y anotar registros va siempre. Buscar, filtrar, sumar, cambiar, borrar, las fotos y los flujos se habilitan por cuenta: pídelo en Soporte. Recuperar lo borrado todavía no está disponible ahí; en la de prueba sí.
- **Lo que todavía no hace:** una entrada para tus clientes, ni cobros dentro de la app.
- **Disponibilidad:** se habilita por cuenta. Si en Meteor no ves **Empresa › Agregar app**, pídelo en Soporte, dentro de Meteor.

Más: [`plugins/meteor-apps/`](plugins/meteor-apps/).

## Maneja tu cuenta desde un asistente

Un servidor MCP remoto para Claude, ChatGPT, GitHub Copilot, Codex, Cursor o tu propio agente. No hay nada que instalar: inicias sesión, revisas los permisos y los apruebas.

| | |
|---|---|
| Dirección | `https://api.met.meteor.com.co/api/v1/mcp` |
| Transporte | Streamable HTTP |
| Autenticación | Inicio de sesión OAuth 2.1, o una API key con el permiso `mcp:use` |

```bash
# Claude Code
claude mcp add --transport http --scope user met https://api.met.meteor.com.co/api/v1/mcp
claude mcp login met

# Codex
codex mcp add met --url https://api.met.meteor.com.co/api/v1/mcp
codex mcp login met

# GitHub Copilot en VS Code
code --add-mcp '{"name":"met","type":"http","url":"https://api.met.meteor.com.co/api/v1/mcp"}'
```

Prueba con: «Muéstrame las conversaciones de WhatsApp que esperan respuesta hoy y redacta las respuestas».

Cursor, Claude Desktop, herramientas y permisos: [`mcp/`](mcp/) (en inglés) · [Guía](https://developers.meteor.com.co/mcp.html)

¿Prefieres una API key y skills ya listas en Claude Code? Instala el plugin [`meteor`](plugins/meteor/): `claude plugin install meteor@meteor`.

## Primer mensaje de WhatsApp desde código

1. Conecta WhatsApp en Meteor (**Canales → WhatsApp**).
2. Crea una API key live en **Ajustes → Desarrolladores**, con `contacts:write` y `channels:send`.
3. Desde tu celular, escríbele «hola» al número de tu empresa. WhatsApp solo deja responder con texto libre durante las 24 horas siguientes al último mensaje de la persona; después hace falta una [plantilla aprobada](https://developers.meteor.com.co/guias/plantillas-whatsapp.html).
4. Corre esto:

```ts
import Met from '@meteor.ia/sdk';               // npm install @meteor.ia/sdk

const met = new Met(process.env.MET_API_KEY!);
const contacto = await met.contacts.create({ phone: '+573001234567', name: 'Yo' });
await met.contacts.sendMessage(contacto.id, 'Hola desde Meteor IA 👋');
```

```python
import os
from meteor_ia import Met                       # pip install meteor-ia

met = Met(os.environ["MET_API_KEY"])
contacto = met.contacts.create(phone="+573001234567", name="Yo")
met.contacts.send_message(contacto["id"], "Hola desde Meteor IA 👋")
```

Si la ventana de 24 horas está cerrada, la API responde `409` con `code: "service_window_closed"`. Ejemplos completos: [TypeScript](typescript/examples/primer-mensaje.ts) · [Python](python/examples/primer_mensaje.py).

## Para plataformas

¿Construyes un SaaS sobre WhatsApp? Meteor IA crea la cuenta de cada cliente y te da un enlace para conectar su número. La bandeja incrustable está en piloto. [WhatsApp para plataformas](https://developers.meteor.com.co/guias/whatsapp-para-plataformas.html) · [Aprovisionamiento](https://developers.meteor.com.co/guias/aprovisionamiento.html)

## Qué hay aquí

| Carpeta | Qué es |
|---|---|
| [`plugins/meteor-apps/`](plugins/meteor-apps/) | Plugin de Claude Code para crear apps sobre Meteor |
| [`plugins/meteor/`](plugins/meteor/) | Plugin de Claude Code para usar tu cuenta, la API y Meteor Studio |
| [`typescript/`](typescript/) | [`@meteor.ia/sdk`](https://www.npmjs.com/package/@meteor.ia/sdk), ejemplos y el contrato OpenAPI |
| [`python/`](python/) | [`meteor-ia`](https://pypi.org/project/meteor-ia/) y ejemplos |
| [`cli/`](cli/) | [`@meteor.ia/cli`](https://www.npmjs.com/package/@meteor.ia/cli) |
| [`mcp/`](mcp/) | El servidor MCP remoto: herramientas y configuración (en inglés) |

**Para agentes de IA:** [`llms.txt`](https://developers.meteor.com.co/llms.txt) · [`llms-full.txt`](https://developers.meteor.com.co/llms-full.txt) · [OpenAPI](typescript/openapi.public.json) · [`typescript/AGENTS.md`](typescript/AGENTS.md) · [skill `meteor-api`](plugins/meteor/skills/meteor-api/SKILL.md) (para Cursor, Codex y otros, copia esa carpeta en `.agents/skills/`)

Es un espejo de solo lectura. ¿Encontraste un problema? Abre un [issue](https://github.com/Welcome-To-Meteor/meteor-ia/issues). Licencia [MIT](LICENSE).
