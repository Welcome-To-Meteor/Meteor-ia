# Las operaciones de datos

Catálogo v1, revisión 8. Son las únicas. Si `met_app_search_operations` devuelve otra `revision`, manda lo que devuelve la herramienta.

**¿Avisar, agendar, aprobar, crear un cliente, moverlo de etapa, escribir en una colección, cobrar, consultar una conexión, resumir, clasificar o preguntarle a un Met?** Eso no es una operación: es una acción, y va en `actions`. Son `team.notify`, `whatsapp.notify`, `contacts.set_stage`, `contacts.find_or_create`, `bookings.slots`, `bookings.create`, `approvals.request`, `approvals.get`, `connections.read`, `payments.link` y `payments.status`, `ai.summarize`, `ai.classify`, `ai.ask_met`, `items.create`, `items.update`: [acciones.md](acciones.md).

## Contenido

- [`contacts.list`](#contactslist): lee
- [`feed.drafts.list`](#feeddraftslist): lee
- [`feed.drafts.approve`](#feeddraftsapprove): escribe
- [`feed.drafts.reject`](#feeddraftsreject): escribe
- [`records.list`](#recordslist): lee
- [`records.create`](#recordscreate): escribe
- [`items.list`](#itemslist): lee
- [`bookings.list`](#bookingslist): lee
- [`subscription.get`](#subscriptionget): lee
- [`records.find`](#recordsfind): lee
- [`records.insert`](#recordsinsert): escribe
- [`records.update`](#recordsupdate): escribe
- [`records.delete`](#recordsdelete): escribe
- [`records.query`](#recordsquery): lee
- [`records.aggregate`](#recordsaggregate): lee
- [`records.batch`](#recordsbatch): escribe
- [`schema.get`](#schemaget): lee
- [`usage.get`](#usageget): lee
- [`me.get`](#meget): lee
- [`items.query`](#itemsquery): lee
- [`records.restore`](#recordsrestore): escribe

Una lista responde `{ "data": [...], "has_more": true, "next_cursor": "…" }`; en la última página no viene `next_cursor`. Una escritura y las que no son listas (`subscription.get`, `schema.get`, `usage.get` y `me.get`) responden `{ "data": { … } }`; `records.batch`, `{ "data": [ … ] }` con una fila por operación. Las fechas llegan en UTC. Cómo se llaman: [puente.md](puente.md).

## contacts.list

**Lee.** Los contactos de la cuenta, del más reciente al más viejo.

Al aprobar, la persona lee: «Ver tus contactos».

| Parámetro | Tipo | Regla |
|---|---|---|
| `limit` | entero | De 1 a 100. Por defecto, 20 |
| `starting_after` | texto | El `next_cursor` de la página anterior, tal cual. Un `id` no sirve: responde `param_invalid` |
| `tag` | texto | — |

| Campo que devuelve | Tipo |
|---|---|
| `id` | entero |
| `name` | texto |
| `phone` | texto o null |
| `email` | texto o null |
| `tags` | lista de texto |
| `last_message_at` | fecha ISO 8601 o null |
| `created_at` | fecha ISO 8601 |

- El orden es el de creación en Meteor, no el del último mensaje: un contacto viejo que escribió hoy sigue abajo. Para ordenar por conversación, usa `last_message_at` sobre lo que ya leíste.
- No filtra por fecha y no devuelve un total. Para contar los nuevos desde una fecha, pide de a 100 y para cuando toda una página tenga `created_at` anterior. Si paras antes, di «al menos» en la pantalla.

## feed.drafts.list

**Lee.** Las publicaciones de la cuenta que esperan aprobación, de la más reciente a la más vieja.

Al aprobar, la persona lee: «Ver tus publicaciones por aprobar».

| Parámetro | Tipo | Regla |
|---|---|---|
| `limit` | entero | De 1 a 100. Por defecto, 20 |
| `starting_after` | texto | El `next_cursor` de la página anterior, tal cual. Un `id` no sirve: responde `param_invalid` |

| Campo que devuelve | Tipo |
|---|---|
| `id` | texto |
| `platform` | texto |
| `format` | texto |
| `content_hash` | texto |
| `proposed_at` | fecha ISO 8601 o null |
| `proposed_timezone` | texto o null |
| `created_at` | fecha ISO 8601 |
| `title` | texto o null |
| `text` | texto o null |
| `topic` | texto o null |
| `caption` | texto o null |
| `hashtags` | lista de texto |
| `slides` | lista de objeto |
| `assets` | lista de objeto |

## feed.drafts.approve

**Escribe.** Aprueba una publicación que espera aprobación. Pide antes la confirmación que dibuja Meteor.

Al aprobar, la persona lee: «Aprobar o rechazar publicaciones por ti».

Meteor le pide confirmación a la persona en su propio diálogo. La app no decide sola.

| Campo que se manda | Tipo | Regla |
|---|---|---|
| `id` | texto | Forma `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`. Obligatorio |
| `expected_hash` | texto | Forma `^[0-9a-f]{64}$`. Obligatorio |
| `confirmation` | texto | Hasta 128 caracteres. Obligatorio |

| Campo que devuelve | Tipo |
|---|---|
| `id` | texto |
| `status` | texto |
| `decided_at` | fecha ISO 8601 |

## feed.drafts.reject

**Escribe.** Rechaza una publicación que espera aprobación, con un motivo de la lista. Pide antes la confirmación que dibuja Meteor.

Al aprobar, la persona lee: «Aprobar o rechazar publicaciones por ti».

Meteor le pide confirmación a la persona en su propio diálogo. La app no decide sola.

| Campo que se manda | Tipo | Regla |
|---|---|---|
| `id` | texto | Forma `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`. Obligatorio |
| `expected_hash` | texto | Forma `^[0-9a-f]{64}$`. Obligatorio |
| `reason_code` | texto | Uno de `no_es_el_tono`, `dato_incorrecto`, `imagen_no_sirve`, `no_publicar_ahora`, `otro`. Obligatorio |
| `confirmation` | texto | Hasta 128 caracteres. Obligatorio |

| Campo que devuelve | Tipo |
|---|---|
| `id` | texto |
| `status` | texto |
| `decided_at` | fecha ISO 8601 |

## records.list

**Lee.** Los registros propios de la app en esta cuenta, del más reciente al más viejo.

Al aprobar, la persona lee: «Guardar y leer sus propios datos».

| Parámetro | Tipo | Regla |
|---|---|---|
| `limit` | entero | De 1 a 100. Por defecto, 20 |
| `starting_after` | texto | El `next_cursor` de la página anterior, tal cual. Un `id` no sirve: responde `param_invalid` |

| Campo que devuelve | Tipo |
|---|---|
| `id` | entero |
| `data` | objeto |
| `created_at` | fecha ISO 8601 |

- La tabla propia es compartida por todas las personas de la cuenta que usan la app. No guardes ahí nada personal de quien la usa.
- De un contacto guarda solo su `contact_id`: su nombre, teléfono y correo se leen de `contacts.list` cada vez.
- Tampoco guardes credenciales, llaves ni datos de pago.
- Caben 10.000 registros por app y cuenta. Cada `data` es un objeto de hasta 64 KB y 64 niveles.
- Estas dos no editan, no borran ni filtran. Si `met_app_search_operations` trae `records.find`, usa las cuatro nuevas en vez de estas: [puente.md](puente.md#registros-completos). Si no las trae: [puente.md](puente.md#cambiar-o-quitar-un-registro).

## records.create

**Escribe.** Guarda un registro propio de la app en esta cuenta. Lo comparten todas las personas de la cuenta que usan la app.

Al aprobar, la persona lee: «Guardar y leer sus propios datos».

| Campo que se manda | Tipo | Regla |
|---|---|---|
| `data` | objeto | Obligatorio |

| Campo que devuelve | Tipo |
|---|---|
| `id` | entero |
| `created_at` | fecha ISO 8601 |

- La tabla propia es compartida por todas las personas de la cuenta que usan la app. No guardes ahí nada personal de quien la usa.
- De un contacto guarda solo su `contact_id`: su nombre, teléfono y correo se leen de `contacts.list` cada vez.
- Tampoco guardes credenciales, llaves ni datos de pago.
- Caben 10.000 registros por app y cuenta. Cada `data` es un objeto de hasta 64 KB y 64 niveles.
- Estas dos no editan, no borran ni filtran. Si `met_app_search_operations` trae `records.find`, usa las cuatro nuevas en vez de estas: [puente.md](puente.md#registros-completos). Si no las trae: [puente.md](puente.md#cambiar-o-quitar-un-registro).

## items.list

**Lee.** Los registros de las colecciones a las que tienes acceso en Met, una colección por consulta, del más reciente al más viejo. No incluye contactos ni la configuración de tus Mets.

Al aprobar, la persona lee: «Ver los registros de tus colecciones».

| Parámetro | Tipo | Regla |
|---|---|---|
| `collection` | texto | Obligatorio |
| `limit` | entero | De 1 a 50. Por defecto, 20 |
| `starting_after` | texto | El `next_cursor` de la página anterior, tal cual. Un `id` no sirve: responde `param_invalid` |
| `status` | texto | — |

| Campo que devuelve | Tipo |
|---|---|
| `id` | entero |
| `collection` | texto |
| `status` | texto |
| `data` | objeto |
| `created_at` | fecha ISO 8601 |
| `updated_at` | fecha ISO 8601 |

- `collection` es el código de la colección, no su nombre. En Meteor sale en la cabecera de la colección, después de un `$`: mándalo sin el `$` y con sus mayúsculas. No hay operación para listar las colecciones: pídele el código a la persona y guárdalo como un ajuste de la app, porque en otra cuenta es otro.
- Los nombres dentro de `data` los puso la cuenta, y un campo vacío puede no venir. Compruébalos antes de pintar.
- Solo filtra por `status`. Para otro campo, `items.query` si `met_app_search_operations` la devuelve; si no, lee las páginas y filtra en la app.
- Es de lectura: una app no crea ni cambia los registros de una colección. Lo que la app guarda va en `records.create`.

## bookings.list

**Lee.** Las reservas de la agenda de la cuenta: hora, estado, recurso, tipo y el número del contacto. No incluye nombres, notas, teléfonos ni enlaces.

Al aprobar, la persona lee: «Ver tus reservas de la agenda».

| Parámetro | Tipo | Regla |
|---|---|---|
| `from` | fecha ISO 8601 | Obligatorio |
| `to` | fecha ISO 8601 | Obligatorio |
| `limit` | entero | De 1 a 100. Por defecto, 20 |
| `starting_after` | texto | El `next_cursor` de la página anterior, tal cual. Un `id` no sirve: responde `param_invalid` |
| `status` | texto | — |
| `resource_id` | entero | — |

| Campo que devuelve | Tipo |
|---|---|
| `id` | entero |
| `starts_at` | fecha ISO 8601 |
| `ends_at` | fecha ISO 8601 |
| `status` | texto |
| `resource` | objeto o null |
| `event_type` | objeto |
| `contact_id` | entero o null |

## subscription.get

**Lee.** La suscripción de esta cuenta a esta app: su estado, hasta cuándo va y la etiqueta del plan.

Al aprobar, la persona lee: «Saber qué plan tienes con tu proveedor».

| Campo que devuelve | Tipo |
|---|---|
| `estado` | texto |
| `hasta` | fecha ISO 8601 |
| `plan` | texto |

## records.find

**Lee.** Los registros propios de la app de un tipo, del más reciente al más viejo. Con `key`, el que tiene esa clave.

Al aprobar, la persona lee: «Buscar en sus propios datos».

| Parámetro | Tipo | Regla |
|---|---|---|
| `type` | texto | Obligatorio |
| `key` | texto | — |
| `limit` | entero | De 1 a 100. Por defecto, 20 |
| `starting_after` | texto | El `next_cursor` de la página anterior, tal cual. Un `id` no sirve: responde `param_invalid` |

| Campo que devuelve | Tipo |
|---|---|
| `id` | entero |
| `type` | texto |
| `key` | texto o null |
| `version` | entero |
| `data` | objeto |
| `created_by` | texto o null |
| `created_at` | fecha ISO 8601 |
| `updated_at` | fecha ISO 8601 |

- **Se habilita por cuenta.** Úsala solo si `met_app_search_operations` la devuelve; si no, `meteor.json` no pasa la validación. Cómo se usan las cuatro: [puente.md](puente.md#registros-completos).

## records.insert

**Escribe.** Guarda un registro propio con su tipo. Con `key`, solo si esa clave no existe en ese tipo: dos personas a la vez no guardan la misma.

Al aprobar, la persona lee: «Guardar sus propios datos».

| Campo que se manda | Tipo | Regla |
|---|---|---|
| `type` | texto | Forma `^[a-z][a-z0-9_-]{0,39}$`. Obligatorio |
| `key` | texto | Hasta 200 caracteres. Forma `^[^\u0000-\u001f\u007f-\u009f]+$` |
| `data` | objeto | Obligatorio |
| `for_contact` | entero | Desde 1 |

| Campo que devuelve | Tipo |
|---|---|
| `id` | entero |
| `version` | entero |
| `created_at` | fecha ISO 8601 |

- **Se habilita por cuenta.** Úsala solo si `met_app_search_operations` la devuelve; si no, `meteor.json` no pasa la validación. Cómo se usan las cuatro: [puente.md](puente.md#registros-completos).

## records.update

**Escribe.** Reemplaza el contenido de un registro propio, solo si nadie lo cambió desde la versión que leíste. El tipo y la clave no cambian.

Al aprobar, la persona lee: «Cambiar sus propios datos».

| Campo que se manda | Tipo | Regla |
|---|---|---|
| `id` | entero | Desde 1. Obligatorio |
| `version` | entero | De 1 a 2147483647. Obligatorio |
| `data` | objeto | Obligatorio |

| Campo que devuelve | Tipo |
|---|---|
| `id` | entero |
| `version` | entero |
| `updated_at` | fecha ISO 8601 |

- **Se habilita por cuenta.** Úsala solo si `met_app_search_operations` la devuelve; si no, `meteor.json` no pasa la validación. Cómo se usan las cuatro: [puente.md](puente.md#registros-completos).

## records.delete

**Escribe.** Borra un registro propio para siempre, solo si nadie lo cambió desde la versión que leíste. Libera su clave y su lugar.

Al aprobar, la persona lee: «Borrar para siempre los datos que guarda, también los de otras personas de tu cuenta».

| Campo que se manda | Tipo | Regla |
|---|---|---|
| `id` | entero | Desde 1. Obligatorio |
| `version` | entero | De 1 a 2147483647. Obligatorio |
| `forever` | sí/no | — |

| Campo que devuelve | Tipo |
|---|---|
| `id` | entero |
| `deleted_at` | fecha ISO 8601 |

- **Se habilita por cuenta.** Úsala solo si `met_app_search_operations` la devuelve; si no, `meteor.json` no pasa la validación. Cómo se usan las cuatro: [puente.md](puente.md#registros-completos).

## records.query

**Lee.** Los registros propios de un tipo, filtrados y ordenados por los campos con índice. Sin `order`, del más reciente al más viejo; con él, solo los que tienen ese campo. Una página puede venir corta o vacía con `has_more` en true: sigue con `next_cursor`.

Al aprobar, la persona lee: «Buscar en sus propios datos».

| Parámetro | Tipo | Regla |
|---|---|---|
| `type` | texto | Obligatorio |
| `where` | texto | — |
| `order` | texto | — |
| `limit` | entero | De 1 a 100. Por defecto, 20 |
| `starting_after` | texto | El `next_cursor` de la página anterior, tal cual. Un `id` no sirve: responde `param_invalid` |
| `for_contact` | entero | Desde 1 |

| Campo que devuelve | Tipo |
|---|---|
| `id` | entero |
| `type` | texto |
| `key` | texto o null |
| `version` | entero |
| `data` | objeto |
| `created_by` | texto o null |
| `created_at` | fecha ISO 8601 |
| `updated_at` | fecha ISO 8601 |
| `for_contact` | entero o null |

- **Se habilita por cuenta.** Úsala solo si `met_app_search_operations` la devuelve; si no, `meteor.json` no pasa la validación.
- `type`, y los campos de `where` y `order`, tienen que estar en `data` de `meteor.json` ([Datos](manifiesto.md#datos)), y esos campos, con `index`. Con otro: `field_not_indexed`.
- `where` es un texto JSON con hasta 5 condiciones `[campo, comparador, valor]`; se cumplen todas: `JSON.stringify([['precio', 'gte', 1000], ['estado', 'eq', 'libre']])`. Comparadores: `eq`, `in` (hasta 20 valores), `gt`, `gte`, `lt`, `lte` y `starts_with`. `select` y `ref` admiten `eq` e `in`; `boolean`, `eq`; `starts_with`, solo `text`. Distingue mayúsculas y tildes.
- El valor va con el tipo del campo: un número sin comillas, `true` o `false`, `2027-01-20` en un `date`, y con hora y zona en un `datetime`.
- `order` es `JSON.stringify(['precio', 'desc'])`. Ordenar por un campo deja por fuera los registros que no lo tienen. Sin `order`, del más reciente al más viejo.
- **Una página puede venir corta o vacía con `has_more: true`:** cada llamada recorre hasta 5.000 registros. Sigue con `next_cursor` hasta que `has_more` sea `false`; no la trates como «no hay datos».
- `next_cursor` vale para el mismo `type`, `where` y `order`.

## records.aggregate

**Lee.** Cuenta, suma, promedia, y saca el mínimo y el máximo de los registros propios de un tipo, con un grupo si lo pides. Hasta 100.000 registros por llamada y 30 llamadas por minuto por persona. La primera condición de `where` tiene que ser la que deja menos.

Al aprobar, la persona lee: «Buscar en sus propios datos».

| Parámetro | Tipo | Regla |
|---|---|---|
| `type` | texto | Obligatorio |
| `measures` | texto | Obligatorio |
| `where` | texto | — |
| `group_by` | texto | — |

| Campo que devuelve | Tipo |
|---|---|
| `group` | texto o null |
| `values` | objeto |

- **Se habilita por cuenta.** Úsala solo si `met_app_search_operations` la devuelve; si no, `meteor.json` no pasa la validación.
- `measures` es un texto JSON con 1 a 5 medidas: `JSON.stringify([['count'], ['sum', 'precio']])`. `count`; `sum` y `avg` sobre números; `min` y `max` sobre números y fechas. Llegan en `values` como `count` y `sum_precio`.
- Responde `{ "data": [{ "group": null, "values": { … } }], "has_more": false }`. Con `group_by`, una fila por valor de ese campo (`text`, `select`, `boolean` o `ref`, con `index`): las 100 de mayor primera medida. `has_more` dice si hay más grupos; no hay cursor.
- **Pon de primera en `where` la condición que deja menos registros.** Suma hasta 100.000 por llamada: con más responde `too_many_rows`, nunca un total a medias. Acota por día o por mes, o guarda el saldo en un registro propio y cámbialo en el mismo `records.batch` que guarda el movimiento.
- 30 llamadas por minuto por persona y 120 entre todas las de la app; `usage.get` dice cuántas van. Pide varias medidas en una sola llamada y no sumes en cada tecla ni en un ciclo.

## records.batch

**Escribe.** Guarda, cambia y borra hasta 25 registros propios de una vez: todos o ninguno. Cada operación pide su propio permiso: `records.insert`, `records.update` o `records.delete`.

Al aprobar, la persona lee: «Guardar varios de sus propios datos a la vez».

| Campo que se manda | Tipo | Regla |
|---|---|---|
| `operations` | lista | De 1 a 25. Obligatorio |

| Campo que devuelve | Tipo |
|---|---|
| `op` | texto |
| `id` | entero |
| `version` | entero o null |
| `created_by` | texto o null |

- **Se habilita por cuenta.** Úsala solo si `met_app_search_operations` la devuelve; si no, `meteor.json` no pasa la validación.
- `operations` es una lista de `{ op: 'insert' | 'update' | 'delete', … }`, cada una con los campos de `records.insert`, `records.update` o `records.delete`. Declara en `permissions` también las que uses.
- Se guardan todas o ninguna. Si una falla, el error trae en `param` cuál fue (`operations/3`) y no queda nada guardado.
- Úsalo cuando dos registros tienen que cuadrar: la venta y las existencias, el traslado y los dos saldos.
- Un mismo registro va una sola vez por lote. No puede apuntar (`ref`) a uno que se crea en el mismo lote. Pesa hasta 256 KB y cuenta como una sola escritura.

## schema.get

**Lee.** Los tipos de registro que declara la app, con sus campos, y las colecciones de la cuenta que puede leer, con los suyos.

Al aprobar, la persona lee: «Saber qué campos tienen sus datos y las colecciones que lee».

| Campo que devuelve | Tipo |
|---|---|
| `types` | objeto |
| `collections` | lista de objeto |

- **Se habilita por cuenta.** Úsala solo si `met_app_search_operations` la devuelve; si no, `meteor.json` no pasa la validación.
- `types` viene como lo declaraste. `collections` trae las colecciones que esta persona ve y la app puede leer, con el `code` que pide `items.list` y sus campos: solo si la app tiene concedida `items.list` o `items.query`.

## usage.get

**Lee.** Cuánto ha usado la app en esta cuenta y cuál es su tope: registros, espacio, corridas de hoy, archivos y sumas en este minuto. `null` es que no hay tope puesto o todavía no se mide.

Al aprobar, la persona lee: «Saber cuánto espacio le queda».

| Campo que devuelve | Tipo |
|---|---|
| `records` | objeto |
| `bytes` | objeto |
| `runs_today` | objeto |
| `files_bytes` | objeto |
| `aggregates_per_minute` | objeto |

- **Se habilita por cuenta.** Úsala solo si `met_app_search_operations` la devuelve; si no, `meteor.json` no pasa la validación.
- Cada uno es `{ "used", "limit" }`. Avísale a la persona antes de que se llene. `limit` en `null`: no hay tope puesto. `used` en `null`: todavía no se mide.

## me.get

**Lee.** Un id propio de esta app para la persona que la abrió, y qué operaciones puede usar. No dice quién es: ni su nombre ni su correo.

Al aprobar, la persona lee: «Distinguir a las personas que la usan, sin saber quiénes son».

| Campo que devuelve | Tipo |
|---|---|
| `id` | texto o null |
| `type` | texto |
| `operations` | lista de texto |

- **Se habilita por cuenta.** Úsala solo si `met_app_search_operations` la devuelve; si no, `meteor.json` no pasa la validación.
- El `id` es de esta app en esta cuenta: en otra app, la misma persona tiene otro. Compáralo con `created_by` de `records.find` y `records.query`. No hay cómo saber su nombre: no se lo pidas a la persona para reconocerla.
- Para que cada quien vea solo lo suyo no filtres por este `id`: pon `"access": "owner"` en el tipo, y lo exige Meteor.
- `operations` son las que esta persona puede usar: esconde los botones de las demás.

## items.query

**Lee.** Los registros de una colección de la cuenta, filtrados por sus campos. Solo se ordenan por `id`. Una página puede venir corta o vacía con `has_more` en true: sigue con `next_cursor`.

Al aprobar, la persona lee: «Ver los registros de tus colecciones».

| Parámetro | Tipo | Regla |
|---|---|---|
| `collection` | texto | Obligatorio |
| `where` | texto | — |
| `order` | texto | — |
| `limit` | entero | De 1 a 100. Por defecto, 20 |
| `starting_after` | texto | El `next_cursor` de la página anterior, tal cual. Un `id` no sirve: responde `param_invalid` |
| `status` | texto | — |

| Campo que devuelve | Tipo |
|---|---|
| `id` | entero |
| `collection` | texto |
| `status` | texto |
| `data` | objeto |
| `created_at` | fecha ISO 8601 |
| `updated_at` | fecha ISO 8601 |

- **Se habilita por cuenta.** Úsala solo si `met_app_search_operations` la devuelve; si no, `meteor.json` no pasa la validación.
- Usa la misma `collection` de `items.list` y ve lo mismo. Las claves de sus campos salen de `schema.get`: no las adivines.
- `where`, como en `records.query`, y sin declarar nada en `data`. Los campos de imagen, archivo, usuario, contacto y registro no se filtran.
- **Solo ordena por `id`:** `JSON.stringify(['id', 'asc'])`, o del más reciente al más viejo si no mandas `order`. Para otro orden, trae las páginas y ordénalas en la app.
- **Una página puede venir corta o vacía con `has_more: true`:** recorre hasta 5.000 registros por llamada. Sigue con `next_cursor` hasta que `has_more` sea `false`.
- En los datos de la cuenta, un número guardado como texto cuenta como número y una hora sin zona se lee en UTC. Lo que no se puede leer no sale.

## records.restore

**Escribe.** Recupera un registro propio borrado hace 30 días o menos, con su mismo id. Si ya está vivo, devuelve su versión de ahora. Con este permiso, `records.delete` guarda una copia ese tiempo, salvo que mandes `forever`.

Al aprobar, la persona lee: «Recuperar lo que se borra: guarda una copia durante 30 días».

| Campo que se manda | Tipo | Regla |
|---|---|---|
| `id` | entero | Desde 1. Obligatorio |

| Campo que devuelve | Tipo |
|---|---|
| `id` | entero |
| `version` | entero |
| `updated_at` | fecha ISO 8601 |

- La tabla propia es compartida por todas las personas de la cuenta que usan la app. No guardes ahí nada personal de quien la usa.
- De un contacto guarda solo su `contact_id`: su nombre, teléfono y correo se leen de `contacts.list` cada vez.
- Tampoco guardes credenciales, llaves ni datos de pago.
- Caben 10.000 registros por app y cuenta. Cada `data` es un objeto de hasta 64 KB y 64 niveles.
- Estas dos no editan, no borran ni filtran. Si `met_app_search_operations` trae `records.find`, usa las cuatro nuevas en vez de estas: [puente.md](puente.md#registros-completos). Si no las trae: [puente.md](puente.md#cambiar-o-quitar-un-registro).
