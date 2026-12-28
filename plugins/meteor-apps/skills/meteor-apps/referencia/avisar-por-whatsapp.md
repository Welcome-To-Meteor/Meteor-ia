# Tarea: que la app avise por WhatsApp

**Lo corto: la acción [`whatsapp.notify`](acciones.md#whatsappnotify).** Manda una plantilla aprobada, sin armar un flujo, y si dos personas tocan a la vez sale un solo mensaje. Lo de abajo es para cuando hay que decidir o encadenar pasos.

Con un flujo, la app le pide a Meteor que lo corra, el flujo envía, y lo publica una persona.

**Dilo antes de construir:** correr un flujo desde una app se habilita por cuenta, y se pide en Soporte. Si la real no lo tiene, la app no se puede aprobar ahí (`app_needs_extended_scope`). La de prueba puede no tener una línea de WhatsApp. No prometas fecha.

## 1. Declara el flujo en `meteor.json`

```json
"flows": [{ "name": "avisar-pedido", "reason": "Avisarle al cliente que su pedido salió", "input": { "contacto": { "type": "number", "required": true }, "pedido": { "type": "number", "required": true } } }]
```

El paso 2 guarda en el pedido cómo va el aviso. En su tipo de `data` van `"aviso": { "type": "select", "options": ["no", "pedido", "enviado"], "required": true }` y `"corrida": { "type": "text", "max": 36 }`, y en `permissions`, `records.query` y `records.update`.

`contacto` es el `contact_id`, no el teléfono. No declares un `text` para el mensaje: quien use la app podría mandar cualquier frase a nombre de la empresa, y pide un permiso aparte.

## 2. Llámalo desde un botón

Avisa solo si `aviso` está en `no`: ni muestres el botón en otro caso. Primero marca el registro, con su `version`, y envía solo si ese cambio pasó. **La `idempotencyKey` no alcanza:** vale por persona, así que dos personas que tocan a la vez enviarían dos mensajes.

```js
const call = window.meteor.datos.call;
if (pedido.data.aviso !== 'no') return; // Otra persona ya avisó, y la pantalla ya lo sabía.
// Si alguien avisó después de que leímos el pedido, falla con `version_conflict` y no se envía nada.
await call('records.update', { id: pedido.id, version: pedido.version, data: { ...pedido.data, aviso: 'pedido' } });
const r = await window.meteor.flows.run('avisar-pedido', { contacto: pedido.data.contact_id, pedido: pedido.data.numero }, { idempotencyKey: `avisar-pedido-${pedido.id}` });
```

Con `status: 'ok'` pásalo a `enviado`. Con `running` déjalo en `pedido`, guarda `r.run_id` en `corrida` y pregunta después con `flows.result(corrida)`: solo le responde a la persona que lo pidió; a las demás, `run_not_found`. Nunca lo devuelvas a `no`. Si el flujo no alcanzó a correr (`flow_not_linked`, `flow_not_declared`, `flow_uses_ai`, `flow_text_not_allowed`, `input_invalid`, `rate_limited`, `runs_quota_exceeded`, `automation_daily_limit_exceeded`), devuélvelo a `no`. Siempre con la versión nueva del registro.

- Un aviso por toque de una persona. Nunca en un ciclo sobre una lista de contactos: para eso Meteor tiene Difusiones.
- La `idempotencyKey` sale del pedido, no de la hora: así el reintento de la misma persona no repite el envío.
- Con `flow_failed`, no reintentes solo con una llave nueva: el mensaje pudo haber salido. Muestra «No pudimos confirmar el aviso» y que la persona lo mire en la conversación.

## 3. Escribe el flujo en borrador

Con `met_create_flow`: `trigger.start` manual y un paso `whatsapp.send_template`.

| Campo del paso | Valor |
|---|---|
| `recipient_contact_ref` | `@{trigger.input.contacto}`. **Sin esto falla:** una corrida de una app no trae contacto |
| `template_name`, `template_language` | Los elige la persona. No inventes un nombre de plantilla |
| `template_params` | Los valores en el orden de la plantilla: `["@{trigger.input.pedido}"]`. Tiene que haber uno por cada variable |
| `sender_line_id` | La elige la persona |

Desde aquí no lo puedes publicar ni correr: responde `real_effect_closed`. Tampoco viaja en el paquete: solo se declara.

## 4. Dile a la persona qué le toca

1. Tener conectada la línea de WhatsApp y una plantilla aprobada por Meta. Si es promoción, Meta la trata como marketing: otro costo y otras reglas.
2. Abrir el flujo en Meteor, elegir plantilla y línea, y publicarlo. **El botón de probar no sirve tal cual:** corre sin entrada y responde que no hay contacto. Para probar, que te diga qué contacto suyo recibe el mensaje. Su `id` viene en `contacts.list`: muéstralo un momento en la app de prueba. Déjale otro borrador, «Prueba: avisar pedido», con ese número en `recipient_contact_ref` y un ejemplo en `template_params`. Ese sí se prueba, y después se borra.
3. Enlazarlo con `avisar-pedido` al aprobar la app.
4. Avisar solo a clientes que aceptaron recibir mensajes.
