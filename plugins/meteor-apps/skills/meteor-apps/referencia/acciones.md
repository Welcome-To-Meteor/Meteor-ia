# Las acciones: lo que la app le pide hacer a Meteor

Catálogo v1, revisión 7. Son estas 16 y ninguna más. **Se habilitan por cuenta,** y se piden en Soporte: `team.notify`, `whatsapp.notify`, `contacts.set_stage`, `bookings.slots`, `bookings.create`, `contacts.find_or_create`, `approvals.request`, `approvals.get`, `connections.read`. **Todavía no están disponibles en ninguna cuenta real, solo en la de prueba:** `payments.link`, `payments.status`, `ai.summarize`, `ai.classify`, `ai.ask_met`, `items.create`, `items.update`. Si `met_app_validate` responde `not_available` en `/actions`, la cuenta donde construyes no las tiene.

Una acción es más corta que un flujo: no hay que armar nada. Usa un flujo cuando hay que decidir, encadenar pasos o hablar con otro sistema.

| `use` | Para |
|---|---|
| [`team.notify`](#teamnotify) | Que alguien del equipo se entere ya: un pedido urgente, una clase que empieza tarde. |
| [`whatsapp.notify`](#whatsappnotify) | Avisarle a un cliente por WhatsApp con una plantilla ya aprobada por Meta. |
| [`contacts.set_stage`](#contactsset_stage) | Mover a un cliente en el embudo desde la app. |
| [`bookings.slots`](#bookingsslots) | Mostrar las horas libres de la agenda de Meteor. |
| [`bookings.create`](#bookingscreate) | Apartar una cita sin que se cruce. Meteor vuelve a mirar la hora justo antes de guardarla. |
| [`contacts.find_or_create`](#contactsfind_or_create) | Atender a alguien que quizá no está en Meteor: lo busca por teléfono y, si no está, lo crea. |
| [`approvals.request`](#approvalsrequest) | Que otra persona dé el visto bueno: un descuento, una cancelación, un gasto. |
| [`approvals.get`](#approvalsget) | Saber si ya respondieron. |
| [`connections.read`](#connectionsread) | Mostrar pedidos, productos o facturas de un sistema que la empresa ya conectó, sin pedir ni ver su llave. |
| [`payments.link`](#paymentslink) | Cobrarle a un cliente con un enlace de la pasarela que la empresa ya tiene conectada. |
| [`payments.status`](#paymentsstatus) | Saber si ya aprobaron el enlace y si ya lo pagaron. |
| [`ai.summarize`](#aisummarize) | Leer rápido un texto largo: un pedido, una queja, las notas de una visita. |
| [`ai.classify`](#aiclassify) | Poner un texto en una de tus categorías: queja, pedido o pregunta. |
| [`ai.ask_met`](#aiask_met) | Resolver una duda con lo que un Met ya sabe de la empresa. |
| [`items.create`](#itemscreate) | Guardar un registro nuevo en una colección de la empresa, donde también lo ven el equipo, los flujos y los Mets. |
| [`items.update`](#itemsupdate) | Cambiar un registro de una colección de la empresa, sin pisar lo que otra persona acaba de cambiar. |

## Cómo se usan

En `meteor.json`, cada una con un nombre tuyo. Quien aprueba lee el motivo y cada `label`:

```json
"actions": [{ "name": "aprobar-descuento", "use": "approvals.request", "reason": "Pedir visto bueno para un descuento.", "input": { "pedido": { "type": "number", "required": true, "label": "Pedido" }, "porcentaje": { "type": "number", "required": true, "label": "Descuento (%)" } } }]
```

Después, `npm run tipos`. En la app, siempre desde un botón: `meteor.actions.run(nombre, entrada, { idempotencyKey })`.

- Responde `{ status: 'ok', action_id, output }`. Si tarda, `{ status: 'running', action_id }`: pregunta después con `meteor.actions.result(action_id)`, con un botón o al volver a abrir.
- **`idempotencyKey` es obligatoria en las que cambian algo y en las de inteligencia artificial,** y vale para todas las personas de la app: si dos tocan a la vez, se hace una sola vez. Sale de lo que la hace única (`pedido-salio-1042`), nunca de la hora. De 8 a 128 letras, números, guiones o guiones bajos.
- **Con la misma llave, Meteor responde lo de la primera vez y no hace nada nuevo,** aunque la cita se haya cancelado después. Si lo mismo puede volver a hacer falta, súmale el intento: un valor que nace al abrir la ventana y se conserva al reintentar (`nuevoIntento`, en `ejemplos/academia`). Con él, dos personas en dos ventanas sí hacen dos cosas: úsalo solo donde eso no daña.
- **`outcome_unknown`: no se sabe si se hizo.** No la repitas, ni con otra llave. Muestra «Revísalo en Meteor antes de repetirlo».
- Quien aprueba enlaza cada una. Mientras tanto, `action_not_linked`.
- Los campos son `number`, `date`, `datetime`, `boolean` o `select` con `options`. Texto libre, solo donde esta página lo dice.

| `code`, en cualquiera | Qué hacer |
|---|---|
| `action_not_declared`, `input_invalid`, `idempotency_key_required`, `idempotency_key_invalid` | Es un error de la app: corrígelo |
| `action_not_linked` | Quien administra tiene que escoger con qué corre, en Empresa › Apps en revisión |
| `permission_required`, `contact_not_allowed`, `contact_not_found` | Esa persona no puede, o ese cliente no está a su alcance. Dilo en la pantalla |
| `actions_quota_exceeded`, `rate_limited` | Se acabaron las del mes, o van muy rápido (20 por minuto por persona y app, 120 por cuenta) |
| `idempotency_key_reused` | Esa llave ya se usó con otros datos |
| `outcome_unknown` | No la repitas: que la persona lo revise en Meteor |
| `unavailable`, `timeout` | Reintenta con la misma llave |

Una app que usa cinco: [`ejemplos/academia/`](../ejemplos/LEEME.md).

## team.notify

**Cambia algo, y gasta una acción del plan.** Que alguien del equipo se entere ya: un pedido urgente, una clase que empieza tarde.

Al aprobar, la persona lee: «Avisar en la campana y el celular de tu equipo». Escoge: el título del aviso y quién lo recibe.

Además, hasta 3 campos tuyos, de tipo `number`, `date`, `datetime`, `boolean`, `select`.

```js
const { output } = await window.meteor.actions.run('pedido-urgente', { pedido: 1042 }, { idempotencyKey: 'pedido-urgente-1042' });
// { accepted: true }
```

- «Aceptado» no es «leído»: di «le avisamos al equipo», no «ya lo vio».
- Tus datos salen en el aviso con su `label`. Hasta tres, sin texto libre.

| `code` | Qué pasa |
|---|---|
| `no_recipients` | Las personas escogidas ya no están: quien administra escoge otras |

## whatsapp.notify

**Cambia algo, y gasta una acción del plan.** Avisarle a un cliente por WhatsApp con una plantilla ya aprobada por Meta.

Al aprobar, la persona lee: «Mandarle a un cliente una plantilla de WhatsApp». Escoge: la línea, la plantilla y qué dato tuyo va en cada espacio. Las de marketing no se pueden. Confirma que esos clientes aceptaron recibir avisos.

Campos suyos, con ese nombre:

```json
"input": { "contact_id": { "type": "number", "required": true } }
```

Además, hasta 10 campos tuyos, de tipo `number`, `date`, `datetime`, `boolean`, `select`.

```js
const { output } = await window.meteor.actions.run('pedido-salio', { contact_id: 21, pedido: 1042 }, { idempotencyKey: 'pedido-salio-1042' });
// { message_id }
```

- Uno por cliente y 200 por app en 24 horas, además de las del mes. Al llegar a cualquiera, falla con `actions_quota_exceeded`: dilo, y no reintentes.
- Uno por toque de una persona, nunca en un ciclo: para muchos están las Difusiones de Meteor.
- Declara `required` cada campo que vaya en la plantilla.
- Díselo a la persona: «El mensaje queda en el chat del cliente, y tus Mets lo leen.»
- Díselo a la persona: «Le puede escribir a cualquier cliente que vea quien la usa, también a uno que la misma app acaba de crear. Como mucho, uno cada 24 horas por cliente y 200 por app, salvo que Meteor le haya puesto otro tope a tu cuenta.»
- Díselo a la persona: «WhatsApp puede cobrar cada mensaje.»
- La persona que toca el botón necesita en Meteor `chat.send`. Si no, `permission_required`.

| `code` | Qué pasa |
|---|---|
| `contact_without_channel` | Ese cliente no tiene WhatsApp en Meteor |
| `template_not_approved` | Quien administra escoge otra plantilla |
| `sending_paused` | La cuenta pausó los envíos |
| `whatsapp_rejected` | WhatsApp no lo aceptó: el motivo se ve en el chat |

## contacts.set_stage

**Cambia algo, y gasta una acción del plan.** Mover a un cliente en el embudo desde la app.

Al aprobar, la persona lee: «Mover a un cliente de etapa en tu embudo». Escoge: nada: las etapas van en `options`, y quien aprueba las lee.

Campos suyos, con ese nombre:

```json
"input": { "contact_id": { "type": "number", "required": true }, "stage": { "type": "select", "options": ["…"], "required": true } }
```

```js
const { output } = await window.meteor.actions.run('pasar-a-cliente', { contact_id: 21, stage: 'Cliente' }, { idempotencyKey: 'cliente-21-pedido-1042' });
// { contact_id }
```

- Escribe en `options` las etapas como se llaman en esa cuenta: cada una tiene las suyas.
- Díselo a la persona: «Los flujos y automatizaciones de tu cuenta que miran la etapa corren, y pueden enviar mensajes o gastar Energía.»
- Díselo a la persona: «Si mandas las etapas a Meta como conversiones, también sale esa.»
- La persona que toca el botón necesita en Meteor `contacts.edit`. Si no, `permission_required`.

| `code` | Qué pasa |
|---|---|
| `stage_unknown` | `hint` trae las que hay |
| `stage_not_changed` | Esa etapa pide otro campo de la ficha |

## bookings.slots

**Solo lee, y no gasta.** Mostrar las horas libres de la agenda de Meteor.

Al aprobar, la persona lee: «Ver los horarios libres de tu agenda». Escoge: qué tipos de cita puede usar la app.

Campos suyos, con ese nombre:

```json
"input": { "from": { "type": "date", "required": true }, "to": { "type": "date" }, "event_type_id": { "type": "number" } }
```

```js
const { output } = await window.meteor.actions.run('horas-libres', { from: '2027-01-20' });
// { event_type_id, duration_min, timezone, slots: [{ starts_at, ends_at }] }
```

- Con un solo tipo de cita, no mandes `event_type_id`.
- Pídelas al abrir o al cambiar de día, no por reloj.
- La persona que toca el botón necesita en Meteor `agenda.view` o `agenda.book`. Si no, `permission_required`.

| `code` | Qué pasa |
|---|---|
| `event_type_unknown` | Hay varios tipos y no dijiste cuál, o ya no está activo |

## bookings.create

**Cambia algo, y gasta una acción del plan.** Apartar una cita sin que se cruce. Meteor vuelve a mirar la hora justo antes de guardarla.

Al aprobar, la persona lee: «Agendarle una cita a un cliente». Escoge: qué tipos de cita puede usar la app.

Campos suyos, con ese nombre:

```json
"input": { "contact_id": { "type": "number", "required": true }, "starts_at": { "type": "datetime", "required": true }, "event_type_id": { "type": "number" } }
```

```js
const { output } = await window.meteor.actions.run('apartar-cita', { contact_id: 21, starts_at: '2027-01-20T15:00:00.000Z' }, { idempotencyKey: 'cita-21-20270120T1500-k3f9' });
// { booking_id }
```

- `starts_at` es uno de los que devolvió `bookings.slots`, tal cual.
- No mueve ni cancela citas: eso se hace en la agenda de Meteor. Por eso la llave lleva el intento (`k3f9`): si allá la cancelan, la misma hora se puede volver a apartar.
- Un cliente tiene como mucho 5 citas por venir, y no se agenda a quien pidió que no lo contacten.
- Díselo a la persona: «Si tienes un calendario conectado, la cita entra ahí y al cliente le llega la invitación por correo.»
- Díselo a la persona: «Salen los recordatorios de WhatsApp que tenga ese tipo de cita, y corren los flujos que esperan una cita nueva.»
- La persona que toca el botón necesita en Meteor `agenda.book`. Si no, `permission_required`.

| `code` | Qué pasa |
|---|---|
| `slot_unavailable` | Alguien tomó esa hora: vuelve a pedir las libres |
| `slot_in_past` | Esa hora ya pasó |
| `calendar_unavailable` | No se pudo mirar el calendario, y no se agendó |
| `contact_bookings_limit` | Ese cliente ya tiene 5 citas por venir: otra la agenda el equipo en Meteor |
| `contact_not_allowed` | Con ese cliente no se puede: el equipo lo revisa en Meteor |

## contacts.find_or_create

**Cambia algo, y gasta una acción del plan.** Atender a alguien que quizá no está en Meteor: lo busca por teléfono y, si no está, lo crea.

Al aprobar, la persona lee: «Buscar a un cliente por su teléfono y crearlo si no está». Escoge: si deja que un texto escrito en la app llegue a donde lo lee un Met: el nombre queda en la ficha. Es un permiso aparte.

Campos suyos, con ese nombre:

```json
"input": { "phone": { "type": "text", "required": true }, "name": { "type": "text" }, "email": { "type": "text" } }
```

```js
const { output } = await window.meteor.actions.run('cliente-del-mostrador', { phone: '+573001234567', name: 'Ana Ruiz' }, { idempotencyKey: 'cliente-573001234567' });
// { contact_id, created }
```

- Si ya existía, no le cambia nada.
- Guarda en tus registros solo el `contact_id`.
- Uno nuevo cuenta en el tope de clientes del plan.
- `name` es solo un nombre: hasta 60 letras, 8 palabras y 4 números, con un espacio después de cada punto y sin direcciones web. `email`, una dirección corta. Revísalos antes de enviar.
- Díselo a la persona: «Un cliente nuevo cuenta en el tope de tu plan y queda asignado a quien usa la app.»
- Díselo a la persona: «Corren los flujos que esperan un cliente nuevo, y pueden enviar mensajes o gastar Energía.»
- La persona que toca el botón necesita en Meteor `contacts.create`. Si no, `permission_required`.

| `code` | Qué pasa |
|---|---|
| `action_text_not_allowed` | Falta ese permiso |
| `channel_required` | La cuenta no tiene WhatsApp conectado, y el cliente nace ahí |
| `contacts_limit_reached` | El plan llegó a su tope |
| `contact_not_created` | Revisa el teléfono |
| `input_invalid` | El teléfono, el nombre o el correo no sirven así: `error.param` dice cuál |

## approvals.request

**Cambia algo, y gasta una acción del plan.** Que otra persona dé el visto bueno: un descuento, una cancelación, un gasto.

Al aprobar, la persona lee: «Pedirle a una persona de tu equipo que apruebe algo». Escoge: el título, quién aprueba y cuánto tiempo hay para responder.

Además, hasta 5 campos tuyos, de tipo `number`, `date`, `datetime`, `boolean`, `select`.

```js
const { output } = await window.meteor.actions.run('aprobar-descuento', { pedido: 1042, porcentaje: 15 }, { idempotencyKey: 'descuento-1042-15' });
// { request_id }
```

- **Aprobar no hace nada por sí solo.** Guarda el `request_id` en tu registro y pregunta con `approvals.get`.
- Quien aprueba ve los datos con su `label`: que se entienda sin abrir la app.
- Nadie aprueba lo que pidió, salvo el dueño o un administrador.
- Díselo a la persona: «Nadie aprueba lo que pide, salvo el dueño o un administrador de la cuenta, y queda anotado. Aprobar no hace nada por sí solo: la app lee la respuesta.»

| `code` | Qué pasa |
|---|---|
| `no_approver` | No hay quien pueda aprobarlo: quien administra agrega a alguien más |

## approvals.get

**Solo lee, y no gasta.** Saber si ya respondieron.

Al aprobar, la persona lee: «Ver si ya respondieron lo que la app pidió aprobar». Escoge: nada.

Campos suyos, con ese nombre:

```json
"input": { "request_id": { "type": "text", "required": true } }
```

```js
const { output } = await window.meteor.actions.run('ver-aprobacion', { request_id });
// { status: 'pending' | 'approved' | 'rejected' | 'expired', decided_at, expires_at }
```

- Pregunta al abrir la pantalla o con un botón, no por reloj.
- No dice quién decidió.

| `code` | Qué pasa |
|---|---|
| `approval_not_found` | Ese `request_id` no es de esta app |

## connections.read

**Solo lee, y no gasta.** Mostrar pedidos, productos o facturas de un sistema que la empresa ya conectó, sin pedir ni ver su llave.

Al aprobar, la persona lee: «Consultar una conexión que tu empresa ya tiene». Escoge: si permite esa consulta. Lee la conexión y cada campo que recibe la app.

```js
const { output } = await window.meteor.actions.run('existencias', { search: 'camisa' });
// { items: [{ name, stock }], next_cursor }
```

- Lleva además `connection: { operation, fields }`, de una lista cerrada: [las consultas que hay](usar-una-conexion.md#las-consultas-que-hay). En `input` va solo lo que tu app manda.
- Pide solo los campos que muestras.
- Ninguna trae datos que identifiquen a un cliente.
- Díselo a la persona: «La app recibe solo los datos de esta lista, y nunca la llave de la conexión. No puede cambiar nada allá.»

| `code` | Qué pasa |
|---|---|
| `connection_disconnected` | La empresa desconectó ese sistema: se conecta otra vez en Conexiones, en Meteor |
| `provider_unavailable` | El otro sistema no respondió: ofrece intentar de nuevo |

## payments.link

**Cambia algo, y gasta una acción del plan.** Cobrarle a un cliente con un enlace de la pasarela que la empresa ya tiene conectada.

Al aprobar, la persona lee: «Pedir un enlace de pago con la pasarela de tu empresa». Escoge: la pasarela, el máximo por enlace y quién aprueba.

Campos suyos, con ese nombre:

```json
"input": { "amount": { "type": "number", "required": true }, "concept": { "type": "select", "options": ["…"], "required": true } }
```

```js
const { output } = await window.meteor.actions.run('cobrar', { amount: 150000, concept: 'Anticipo' }, { idempotencyKey: 'anticipo-pedido-1042' });
// { payment_id }
```

- `amount` va en pesos colombianos, entero: `150000` son ciento cincuenta mil pesos.
- **Aquí aprobar sí crea algo:** el enlace. Guarda el `payment_id` en tu registro y pregunta con `payments.status`.
- Arma la llave con el pedido, no con la hora. La tarea completa: [enlace-de-pago.md](enlace-de-pago.md).
- Díselo a la persona: «Una persona que tú escojas aprueba cada enlace, con el monto y el concepto a la vista. Al aprobarlo, se crea.»
- Díselo a la persona: «El dinero va directo a la cuenta de tu empresa en la pasarela, que cobra su comisión de siempre.»
- La persona que toca el botón necesita en Meteor `chat.send`. Si no, `permission_required`.

| `code` | Qué pasa |
|---|---|
| `amount_above_limit` | Pasa del máximo que puso la empresa: muéstralo |
| `no_approver` | No hay otra persona que lo pueda aprobar |
| `connection_disconnected` | La pasarela está desconectada |

## payments.status

**Solo lee, y no gasta.** Saber si ya aprobaron el enlace y si ya lo pagaron.

Al aprobar, la persona lee: «Ver si ya pagaron un enlace que pidió la app». Escoge: nada.

Campos suyos, con ese nombre:

```json
"input": { "payment_id": { "type": "text", "required": true }, "transaction_id": { "type": "text" } }
```

```js
const { output } = await window.meteor.actions.run('ver-pago', { payment_id });
// { status, url, needs_transaction_id }
```

- «Pagado» es solo `paid`: `test_paid` no trajo dinero. [Qué es cada `status`](enlace-de-pago.md#pídelo-y-pregunta-cómo-va).
- Con Wompi hace falta el número de la transacción, en `transaction_id`.
- Pregunta al abrir la pantalla o con un botón, no por reloj.
- La persona que toca el botón necesita en Meteor `chat.send`. Si no, `permission_required`.

| `code` | Qué pasa |
|---|---|
| `transaction_mismatch` | Ese número es de otro enlace o de otro monto |
| `provider_unavailable` | La pasarela no respondió |

## ai.summarize

**No cambia nada, pero gasta Energía de la empresa cada vez.** Leer rápido un texto largo: un pedido, una queja, las notas de una visita.

Al aprobar, la persona lee: «Resumir un texto con inteligencia artificial». Escoge: si deja que la inteligencia artificial lea lo que se escribe en la app. Es un permiso aparte.

Campos suyos, con ese nombre:

```json
"input": { "text": { "type": "text", "required": true } }
```

```js
const { output } = await window.meteor.actions.run('resumir-pedido', { text: pedido }, { idempotencyKey: 'resumen-1042-k3f9' });
// { summary }
```

- Hasta 4.000 letras. Junta varios registros en un solo `text` en vez de pedir uno por uno.
- La respuesta es para leer y puede equivocarse: no borres, cobres ni apruebes solo por lo que diga.
- La tarea completa: [usar-inteligencia-artificial.md](usar-inteligencia-artificial.md).
- Díselo a la persona: «Gasta Energía de tu empresa cada vez que se usa. Cada app tiene un tope al día.»
- Díselo a la persona: «La inteligencia artificial lee lo que se escribe en la app, también si lo escribió un cliente. No puede hacer nada con eso: solo responde.»

| `code` | Qué pasa |
|---|---|
| `action_text_not_allowed` | Falta ese permiso |
| `ai_quota_exceeded` | La app llegó a su tope de hoy, que se renueva a la medianoche de la empresa, o su tope está en 0 y no vuelve hasta que lo suban. El código es el mismo: di que por ahora no está disponible, sin prometer cuándo vuelve |
| `ai_limit_not_set` | La cuenta todavía no tiene un tope de gasto para sus apps |
| `energy_depleted` | La empresa se quedó sin Energía |
| `ai_timeout` | Está tardando: reintenta con un botón y la misma llave |
| `ai_answer_expired` | La respuesta ya no está guardada: pídela con una llave nueva, y gasta otra vez |
| `ai_answer_invalid` | No salió una respuesta que sirva: pídela con una llave nueva, y gasta otra vez |

## ai.classify

**No cambia nada, pero gasta Energía de la empresa cada vez.** Poner un texto en una de tus categorías: queja, pedido o pregunta.

Al aprobar, la persona lee: «Clasificar un texto en una de tus categorías». Escoge: lo mismo que en `ai.summarize`. Lee además todo lo que puede responder.

Campos suyos, con ese nombre:

```json
"input": { "text": { "type": "text", "required": true } }
```

```js
const { output } = await window.meteor.actions.run('tipo-de-mensaje', { text: mensaje }, { idempotencyKey: 'tipo-mensaje-88-k3f9' });
// { answer }
```

- Lleva además `answers`, de 2 a 20 respuestas posibles.
- `answer` es una de ellas, o `null` si ninguna le va: muestra «Sin clasificar».
- La tarea completa: [usar-inteligencia-artificial.md](usar-inteligencia-artificial.md).
- Díselo a la persona: «Gasta Energía de tu empresa cada vez que se usa. Cada app tiene un tope al día.»
- Díselo a la persona: «La inteligencia artificial lee lo que se escribe en la app, también si lo escribió un cliente. No puede hacer nada con eso: solo responde.»

| `code` | Qué pasa |
|---|---|
| `action_text_not_allowed` | Falta ese permiso |
| `ai_quota_exceeded` | La app llegó a su tope de hoy, que se renueva a la medianoche de la empresa, o su tope está en 0 y no vuelve hasta que lo suban. El código es el mismo: di que por ahora no está disponible, sin prometer cuándo vuelve |
| `energy_depleted` | La empresa se quedó sin Energía |
| `ai_timeout` | Está tardando: reintenta con un botón y la misma llave |

## ai.ask_met

**No cambia nada, pero gasta Energía de la empresa cada vez.** Resolver una duda con lo que un Met ya sabe de la empresa.

Al aprobar, la persona lee: «Preguntarle algo a un Met de tu cuenta». Escoge: a qué Met se le pregunta, y si deja que lea lo que se escribe en la app.

Campos suyos, con ese nombre:

```json
"input": { "question": { "type": "text", "required": true } }
```

```js
const { output } = await window.meteor.actions.run('preguntar', { question: '¿Hacen envíos a Pasto?' }, { idempotencyKey: 'pregunta-k3f9q2z7' });
// { answer }
```

- Contesta como a un cliente. Desde aquí no busca, no agenda ni escribe.
- Cada pregunta va sola: no recuerda la anterior.
- La tarea completa: [usar-inteligencia-artificial.md](usar-inteligencia-artificial.md).
- Díselo a la persona: «Gasta Energía de tu empresa cada vez que se usa. Cada app tiene un tope al día.»
- Díselo a la persona: «La inteligencia artificial lee lo que se escribe en la app, también si lo escribió un cliente. No puede hacer nada con eso: solo responde.»
- Díselo a la persona: «El Met responde con lo que sabe de tu empresa, como le respondería a un cliente. Desde aquí no usa herramientas ni le escribe a nadie.»

| `code` | Qué pasa |
|---|---|
| `met_not_available` | Ese Met ya no está activo, o la cuenta no lo deja responder |
| `action_text_not_allowed` | Falta ese permiso |
| `ai_quota_exceeded` | La app llegó a su tope de hoy, que se renueva a la medianoche de la empresa, o su tope está en 0 y no vuelve hasta que lo suban. El código es el mismo: di que por ahora no está disponible, sin prometer cuándo vuelve |
| `energy_depleted` | La empresa se quedó sin Energía |
| `ai_timeout` | Está tardando: reintenta con un botón y la misma llave |

## items.create

**Cambia algo, y gasta una acción del plan.** Guardar un registro nuevo en una colección de la empresa, donde también lo ven el equipo, los flujos y los Mets.

Al aprobar, la persona lee: «Crear registros en una de tus colecciones». Escoge: la colección, y en qué campo suyo cae cada dato que manda la app.

Además, hasta 20 campos tuyos, de tipo `number`, `date`, `datetime`, `boolean`, `select`.

```js
const { output } = await window.meteor.actions.run('guardar-visita', { fecha: '2027-01-20', valor: 85000 }, { idempotencyKey: 'visita-20270120-k3f9' });
// { item_id, updated_at }
```

- Para lo que solo usa tu app, usa `records.create`: no gasta acciones.
- Marca `required` cada dato que la colección exige: si no, quien aprueba no la puede escoger.
- Un `select` solo puede traer opciones que ya tenga el campo, escritas igual.
- No escribe texto libre, en ninguna colección: usa `select`, o guarda el texto en tus registros con `records.create`. Tampoco correos, direcciones web, personas, contactos, archivos ni campos calculados.
- Díselo a la persona: «Corren los flujos y automatizaciones que miran esa colección, y pueden enviar mensajes o gastar Energía.»
- Díselo a la persona: «Tus Mets leen lo que guarda, como el resto de la colección. Texto libre no puede guardar: solo números, fechas, sí o no y las opciones que ya tienen tus campos.»
- La persona que toca el botón necesita en Meteor `data.create`. Si no, `permission_required`.

| `code` | Qué pasa |
|---|---|
| `field_not_allowed` | Quien administra no permitió ese dato: `error.param` dice cuál. No lo mandes |
| `item_not_saved` | Meteor no aceptó esos datos en la colección |
| `permission_required` | Esa persona no puede editar la colección en Meteor |

## items.update

**Cambia algo, y gasta una acción del plan.** Cambiar un registro de una colección de la empresa, sin pisar lo que otra persona acaba de cambiar.

Al aprobar, la persona lee: «Cambiar registros de una de tus colecciones». Escoge: la colección, y en qué campo suyo cae cada dato que manda la app.

Campos suyos, con ese nombre:

```json
"input": { "item_id": { "type": "number", "required": true }, "updated_at": { "type": "datetime", "required": true } }
```

Además, hasta 18 campos tuyos, de tipo `number`, `date`, `datetime`, `boolean`, `select`.

```js
const { output } = await window.meteor.actions.run('cerrar-visita', { item_id: 812, updated_at: '2027-01-20T15:00:00.000Z', estado: 'hecha' }, { idempotencyKey: 'visita-812-hecha-k3f9' });
// { item_id, updated_at }
```

- `item_id` y `updated_at` son el `id` y el `updated_at` del registro como te lo dio `items.list` o `items.query`, tal cual. Después de guardar, usa el `updated_at` de la respuesta.
- Lo que no mandas queda como está. No borra registros ni vacía un campo.
- Si repites con la misma llave y entre tanto borraron el registro, la respuesta es `item_not_found` aunque la primera vez sí se guardó.
- Los tipos de dato son los mismos de `items.create`.
- Díselo a la persona: «Puede cambiar cualquier registro de esa colección que quien la usa pueda editar, también los que no creó la app. Solo en los campos que escojas, y nunca borra.»
- Díselo a la persona: «Corren los flujos y automatizaciones que miran esa colección, y pueden enviar mensajes o gastar Energía.»
- Díselo a la persona: «Tus Mets leen lo que guarda, como el resto de la colección. Texto libre no puede guardar: solo números, fechas, sí o no y las opciones que ya tienen tus campos.»
- La persona que toca el botón necesita en Meteor `data.edit`. Si no, `permission_required`.

| `code` | Qué pasa |
|---|---|
| `item_changed` | Alguien lo cambió después de que lo leíste. Léelo otra vez, muéstralo y pregunta: nunca lo repitas solo |
| `item_not_found` | Ese registro no está en la colección que escogió la empresa |
| `field_not_allowed` | Quien administra no permitió ese dato: `error.param` dice cuál. No lo mandes |
| `item_not_saved` | Meteor no aceptó esos datos en la colección |
| `permission_required` | Esa persona no puede editar la colección en Meteor |
