# El manifiesto: `meteor.json`

## Contenido

- [Ejemplo](#ejemplo)
- [Campos](#campos)
- [Datos](#datos)
- [Errores por código](#errores-por-código)
  - Cuenta y permiso: [`not_sandbox`](#not_sandbox), [`not_builder`](#not_builder), [`apps_not_enabled`](#apps_not_enabled), [`apps_unavailable`](#apps_unavailable), [`apps_limit_reached`](#apps_limit_reached), [`slug_taken`](#slug_taken), [`app_not_found`](#app_not_found), [`real_effect_closed`](#real_effect_closed), [`validation_error`](#validation_error)
  - Manifiesto: [`manifest_missing`](#manifest_missing), [`manifest_invalid`](#manifest_invalid), [`manifest_version_unsupported`](#manifest_version_unsupported), [`manifest_field_unknown`](#manifest_field_unknown), [`manifest_field_invalid`](#manifest_field_invalid), [`manifest_text_too_long`](#manifest_text_too_long), [`manifest_id_invalid`](#manifest_id_invalid), [`manifest_id_changed`](#manifest_id_changed), [`permissions_invalid`](#permissions_invalid), [`action_unknown`](#action_unknown), [`not_available`](#not_available), [`data_change_unsafe`](#data_change_unsafe), [`operation_unknown`](#operation_unknown)
  - Archivos del paquete: [`entry_not_found`](#entry_not_found), [`file_rejected`](#file_rejected), [`file_content_mismatch`](#file_content_mismatch), [`path_reserved`](#path_reserved), [`secret_detected`](#secret_detected), [`network_not_allowed`](#network_not_allowed), [`path_absolute`](#path_absolute), [`polling_too_fast`](#polling_too_fast), [`install_file_invalid`](#install_file_invalid), [`flow_step_not_allowed`](#flow_step_not_allowed), [`flow_uses_ai`](#flow_uses_ai), [`deploy_empty`](#deploy_empty), [`deploy_too_many_files`](#deploy_too_many_files), [`deploy_too_large`](#deploy_too_large)
  - Subida: [`bundle_summary_invalid`](#bundle_summary_invalid), [`bundle_too_large`](#bundle_too_large), [`app_installed_from_partner`](#app_installed_from_partner), [`deploy_in_progress`](#deploy_in_progress), [`upload_not_found`](#upload_not_found), [`upload_expired`](#upload_expired), [`upload_busy`](#upload_busy), [`content_length_required`](#content_length_required), [`bundle_missing`](#bundle_missing), [`zip_invalid`](#zip_invalid), [`zip_size_mismatch`](#zip_size_mismatch), [`zip_hash_mismatch`](#zip_hash_mismatch), [`bundle_mismatch`](#bundle_mismatch), [`deploy_files_rejected`](#deploy_files_rejected), [`deploy_upload_failed`](#deploy_upload_failed), [`deploy_not_uploading`](#deploy_not_uploading), [`deploy_failed`](#deploy_failed)
  - Envío a revisión: [`confirm_required`](#confirm_required), [`deploy_not_found`](#deploy_not_found), [`deploy_not_ready`](#deploy_not_ready), [`publish_needs_person`](#publish_needs_person), [`publish_consent_required`](#publish_consent_required), [`publish_permission_required`](#publish_permission_required), [`publish_not_available`](#publish_not_available), [`builder_connection_required`](#builder_connection_required), [`deploy_returned`](#deploy_returned), [`already_in_review`](#already_in_review), [`app_needs_extended_scope`](#app_needs_extended_scope)

Va en la raíz del paquete. Es un JSON sin comentarios. Un campo que no está en esta página es un error.

## Ejemplo

```json
{
  "manifest_version": 1,
  "id": "agenda-del-dia",
  "name": "Agenda del día",
  "description": "Los contactos que hay que llamar hoy.",
  "entry": "index.html",
  "permissions": [
    {
      "operation": "contacts.list",
      "reason": "Mostrar a quién hay que llamar."
    }
  ],
  "surfaces": {
    "menu": {
      "label": "Agenda"
    }
  }
}
```

## Campos

| Campo | Tipo | Obligatorio | Regla | Para qué |
|---|---|---|---|---|
| `manifest_version` | entero | Sí | Solo `1` | La versión del manifiesto. |
| `id` | texto | Sí | Forma `^[a-z][a-z0-9-]{2,39}$` | El identificador de la app. No cambia entre versiones. |
| `name` | texto | Sí | De 1 a 40 caracteres | El nombre que ve la persona. |
| `description` | texto | No | Hasta 280 caracteres | Qué hace la app, en una o dos frases. |
| `entry` | texto | Sí | De 1 a 512 caracteres | La ruta del archivo que se abre primero. Normalmente, `index.html`. |
| `permissions` | lista | No | Hasta 20 entradas | Las operaciones que usa la app. Sin esto, la app no lee datos. |
| `permissions[].operation` | texto | Sí | No vacío | El nombre exacto de la operación. |
| `permissions[].reason` | texto | Sí | De 1 a 140 caracteres | Para qué la usa la app. Lo lee quien aprueba. |
| `surfaces` | objeto | No | — | Cómo aparece la app dentro de Meteor. |
| `surfaces.menu` | objeto | No | — | La entrada en el menú de Empresa. Sin ella, la app aparece con su `slug` como nombre. |
| `surfaces.menu.label` | texto | Sí | De 1 a 40 caracteres | El texto de la entrada. |
| `surfaces.menu.icon` | texto | No | Solo `app-window`, `layout-dashboard`, `store`, `shopping-cart`, `package`, `truck`, `receipt`, `credit-card`, `wallet`, `bar-chart`, `calendar`, `users`, `headphones`, `file-text`, `book-open`, `clipboard-list`, `megaphone`, `globe`, `apple` | El ícono de la entrada. Sin él, sale una ventana. |
| `data` | objeto | No | — | Los registros que guarda la app, con sus campos: [Datos](#datos). Se habilita por cuenta. |
| `data.schema_version` | entero | Sí | Desde 1 | Empieza en 1. Súbela cuando un cambio pueda dejar sin cumplir lo ya guardado. |
| `data.migration` | texto | No | Solo `keep` | Con un cambio así, dice qué hacer con lo guardado. `keep`: queda como está. |
| `data.types` | objeto | Sí | Hasta 30 campos | Un tipo de registro por clave: es el `type` de `records.insert`. |
| `actions` | lista | No | Hasta 20 entradas | Lo que la app le pide hacer a Meteor: avisar, agendar, mover un cliente. Quien aprueba escoge con qué corre cada una. Se habilita por cuenta. |
| `actions[].name` | texto | Sí | Forma `^[a-z][a-z0-9-]{1,39}$` | El nombre con el que la app la pide en `meteor.actions.run`. |
| `actions[].use` | texto | Sí | Forma `^[a-z]+\.[a-z_]+$` | La acción de Meteor, de una lista cerrada. |
| `actions[].reason` | texto | Sí | De 1 a 140 caracteres | Para qué la usa la app. Lo lee quien aprueba. |
| `actions[].connection` | objeto | No | — | Solo en `connections.read`: qué consulta en una conexión que la empresa ya tiene. [Cómo se usa](usar-una-conexion.md). |
| `actions[].connection.operation` | texto | Sí | Forma `^[a-z]+\.[a-z_]+\.[a-z_]+$` | La consulta exacta, de una lista cerrada. |
| `actions[].connection.fields` | lista | Sí | Hasta 20 entradas | Los campos que recibe la app. Quien aprueba los lee uno por uno: pide solo los que muestras. |
| `actions[].answers` | lista | No | Hasta 20 entradas | Solo en `ai.classify`: todo lo que puede responder, de 2 a 20. Quien aprueba las lee todas. [Cómo se usa](usar-inteligencia-artificial.md). |
| `actions[].input` | objeto | No | Hasta 20 campos | Los datos que la app le manda, por nombre, como en `flows[].input`. Además: `select` con `options`, que lee completas quien aprueba, y `label`, el nombre que ve la gente. Lo que no esté aquí se rechaza. |
| `flows` | lista | No | Hasta 20 entradas | Los flujos de Meteor que la app corre. Quien aprueba enlaza cada uno con un flujo de su cuenta. Se habilita por cuenta. |
| `flows[].name` | texto | Sí | Forma `^[a-z][a-z0-9-]{1,39}$` | El nombre con el que la app lo llama en `meteor.flows.run`. |
| `flows[].reason` | texto | Sí | De 1 a 140 caracteres | Para qué lo usa la app. Lo lee quien aprueba. |
| `flows[].input` | objeto | No | Hasta 20 campos | Los datos que la app le manda, por nombre: `{ "reserva": { "type": "number", "required": true } }`. Tipos: `text`, `number`, `boolean`, `date` y `datetime`. Lo que no esté aquí se rechaza. |
| `on` | lista | No | Hasta 10 entradas | Qué flujo corre cuando se crea, cambia o se borra un registro: [Cuando cambia un registro](flujos-y-archivos.md#cuando-cambia-un-registro). Se habilita por cuenta. |
| `on[].type` | texto | Sí | No vacío | El tipo de registro, de `data.types`. |
| `on[].event` | texto | Sí | Solo `created`, `updated`, `deleted` | `created`, `updated` o `deleted`. |
| `on[].run` | texto | Sí | Forma `^[a-z][a-z0-9-]{1,39}$` | El `name` de un flujo de `flows` que no pida ningún dato obligatorio. |
| `documents` | lista | No | Hasta 10 entradas | Los PDF que arma la app con la marca de la empresa. Necesita un campo `file` en `data`. Se habilita por cuenta. |
| `documents[].name` | texto | Sí | Forma `^[a-z][a-z0-9-]{1,39}$` | El nombre con el que la app lo pide en `meteor.files.pdf`. |
| `documents[].template` | texto | Sí | Solo `receipt`, `order`, `certificate` | La plantilla: recibo, orden o certificado. |
| `documents[].title` | texto | Sí | De 1 a 60 caracteres | El título que sale en el papel. No se cambia al armarlo. |
| `documents[].reason` | texto | Sí | De 1 a 140 caracteres | Para qué lo arma la app. Lo lee quien aprueba. |
| `links` | lista | No | Hasta 10 entradas | Los sitios de afuera que la app puede abrir. Meteor le muestra la dirección a la persona cada vez. Se habilita por cuenta. |
| `links[].host` | texto | Sí | Forma `^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$`. Hasta 100 caracteres | El sitio exacto, sin `https://`, ruta ni comodines: `wa.me`. |
| `links[].reason` | texto | Sí | De 1 a 140 caracteres | Para qué lo abre la app. Lo lee quien aprueba. |

## Datos

`data` dice qué guarda la app. Meteor lo exige al escribir: un campo mal escrito se rechaza y el error dice cuál, en vez de guardarse. Con `index`, un campo se filtra, se ordena y se suma en la base (`records.query` y `records.aggregate`).

```json
{
  "data": {
    "schema_version": 1,
    "types": {
      "reserva": {
        "label": "Reserva",
        "access": "team",
        "key": {
          "required": true,
          "hint": "silla|inicio"
        },
        "fields": {
          "silla": {
            "type": "text",
            "required": true,
            "index": true,
            "max": 40
          },
          "inicio": {
            "type": "datetime",
            "required": true,
            "index": true
          },
          "precio": {
            "type": "number",
            "index": true,
            "min": 0
          },
          "estado": {
            "type": "select",
            "options": [
              "libre",
              "tomada"
            ],
            "index": true
          },
          "cliente": {
            "type": "ref",
            "to": "cliente"
          }
        }
      },
      "cliente": {
        "fields": {
          "contact_id": {
            "type": "number",
            "required": true,
            "index": true
          }
        }
      }
    }
  }
}
```

| Tipo de campo | Qué recibe | Reglas propias |
|---|---|---|
| `text` | Texto | `max`: el largo, hasta 65.536. Con `index`, hasta 200, y ese es el que toma si no lo dices |
| `number` | Número, no texto | `min`, `max` |
| `boolean` | `true` o `false` | — |
| `date` | `2027-01-20` | — |
| `datetime` | ISO 8601 con zona: `2027-01-20T10:00:00-05:00` | — |
| `select` | Una de las opciones | `options`, obligatorio: hasta 100 |
| `ref` | El `id` de un registro de la app, como número | `to`, obligatorio: a qué tipo apunta. Tiene que existir al ponerla; si después se borra, la que ya estaba se conserva |
| `file` | La referencia de un archivo | Sin índice |
| `json` | Cualquier cosa, sin revisar por dentro | Sin índice |

- Hasta 30 tipos y 60 campos por tipo. Por tipo, `index` en 4 de texto (`text`, `select`, `boolean`, `ref`), 4 de número y 2 de fecha. Ponlo solo donde filtras, ordenas o sumas: cada uno hace más lenta la escritura.
- `access`: con `team`, lo ven todas las personas de la cuenta que usan la app. Con `owner`, solo quien lo creó, y lo exige la base: «mis tareas», «mis borradores». Pasar de `team` a `owner` hace privado lo ya guardado; si una persona tenía dos registros con la misma `key`, el más nuevo la pierde.
- `access: "customer"`, con `customer`: el equipo ve todo y cada cliente final, solo lo suyo. `can` dice qué puede hacer (`read`, `create`, `update`); `write`, los únicos campos que escribe; `hide`, los que nunca ve. Es lo máximo: el dueño elige en Met qué abre. Se habilita por cuenta; si no, `not_available`. Con ejemplo y cómo se prueba: [para-tus-clientes.md](para-tus-clientes.md).
- Un cliente final solo tiene `schema.get`, `me.get`, `records.query`, `records.find`, `records.insert` y `records.update`. Al cambiar manda solo sus campos; los demás quedan como estaban. Su `key` es suya: dos clientes pueden usar la misma.
- `key.shared: true`, en un tipo de clientes: la clave es una para todos. Para lo que se reparte, como una silla o una hora: el segundo recibe `key_taken`, sin saber de quién es. El dueño lo lee antes de abrirla.
- Para guardarle algo a un cliente, el equipo manda `for_contact` (el id de su contacto) en `records.insert` o en cada `insert` de `records.batch`, y lo encuentra con `for_contact` en `records.query`. Pide `contacts.list` y un tipo `customer`. Guardarle algo no lo invita: entra cuando el dueño le crea el enlace. Un cliente final no manda ni recibe ese campo.
- `public`, en un tipo `team`: lo que la app ofrece para una página que cualquiera ve sin entrar y que Google puede encontrar. Sirve para cursos, horarios, precios o un menú. `title` (obligatorio), `date`, `price` con `currency`, `text`, `show` (hasta 6 campos más) y `only` (qué opciones de un `select` se muestran). El dueño marca en Met, campo por campo, y la publica él. Se habilita por cuenta; si no, `not_available`. Ejemplo: [para-tus-clientes.md](para-tus-clientes.md#5-una-página-que-se-ve-sin-entrar-opcional).
- En `public` no pongas personas: un campo `file`, `ref` o `json`, o uno que se llame como cliente, alumno, profesor, teléfono, correo, dirección o nota, no se muestra. Cuentan la clave y la etiqueta. Un tipo que habla de personas no se muestra completo, ni su `nombre`: el que se llama `profesores`, `empleados`, `equipo`, `reserva`, `cita` o `pedido`, o el que tiene un campo de un cliente, un teléfono o un correo. Separa lo público en su propio tipo.
- Si una versión nueva cambia `public`, o la clase o la etiqueta de un campo que nombra, ese tipo deja de verse hasta que el dueño publique otra vez: avísale.
- La página la arma Meteor con esos datos: no trae el diseño ni el código de la app. No la repitas en la app.
- `key.required` obliga a mandar la clave. `key.hint` recuerda cómo se arma; sale en el error.
- Un campo o un `type` que no está aquí se rechaza. Un `null` cuenta como vacío.
- `records.create` y `records.list` no saben de tipos: en una app con `data`, usa `records.insert` y `records.query`.
- Agregar un tipo, un campo opcional, una opción o un índice pasa solo. Lo demás: [`data_change_unsafe`](#data_change_unsafe).
- No guardes ahí nombres, teléfonos ni correos de un contacto: guarda su `contact_id`.

## Errores por código

Los de `errors[]` traen `param` (dónde está), `code` y, muchos, `hint` (cómo se arregla). Los demás traen `code` y un mensaje.

### Cuenta y permiso

#### not_sandbox

El permiso no es de una cuenta de prueba. **Qué hacer:** Pídele a la persona que abra en Met la cuenta de su empresa, no la de prueba, y vuelva a conectar `meteor-apps`: Meteor encuentra sola la cuenta de prueba. Si no tiene, se crea en Empresa › Agregar app › Con tu asistente de IA › Ver cómo.

#### not_builder

La persona ya no está en el equipo de la cuenta real. **Qué hacer:** No tiene arreglo desde aquí. Díselo.

#### apps_not_enabled

Las apps no están habilitadas para esta cuenta. **Qué hacer:** Díselo a la persona y para.

#### apps_unavailable

El servicio de apps no respondió. **Qué hacer:** Espera un momento y repite la misma llamada una vez.

#### apps_limit_reached

La cuenta llegó al máximo de apps. **Qué hacer:** Trabaja sobre una app que ya exista (`met_app_status`).

#### slug_taken

Otra app ya usa esa dirección. **Qué hacer:** Propón otro `slug`.

#### app_not_found

No hay una app con ese `app_id` en la cuenta de prueba. **Qué hacer:** Busca el `app_id` con `met_app_status` sin parámetros.

#### real_effect_closed

Lo que pediste saldría de la cuenta donde construyes: enviar, cobrar, llamar a otro sistema o tocar algo que no es de esa cuenta. **Qué hacer:** Déjalo escrito (el flujo, en borrador) y dile a la persona qué escoger, cómo probarlo y que lo publique ella en Meteor. Un aviso por WhatsApp no se prueba con el botón tal cual: [avisar-por-whatsapp.md](avisar-por-whatsapp.md#4-dile-a-la-persona-qué-le-toca).

#### validation_error

Un parámetro de la llamada falta o tiene mala forma. `param` dice cuál. **Qué hacer:** Corrige ese parámetro.

### Manifiesto

#### manifest_missing

El paquete no trae `meteor.json` en la raíz. **Qué hacer:** Ponlo junto a `index.html`. Con la plantilla va en `public/meteor.json`.

#### manifest_invalid

El manifiesto no es un objeto JSON válido, o trae errores en `errors[]`. **Qué hacer:** Corrige cada uno por su `hint`.

#### manifest_version_unsupported

`manifest_version` falta o no se admite. **Qué hacer:** Usa `"manifest_version": 1`, como número.

#### manifest_field_unknown

Hay un campo que el manifiesto no tiene. **Qué hacer:** Quítalo. Los campos que existen están en [Campos](#campos).

#### manifest_field_invalid

Falta un campo obligatorio o su valor no es del tipo esperado. **Qué hacer:** Mira `param` y la tabla de [Campos](#campos).

#### manifest_text_too_long

Un texto pasa de su máximo. **Qué hacer:** Acórtalo al máximo que dice la tabla de [Campos](#campos).

#### manifest_id_invalid

El `id` no cumple la forma, o lo usa otra app de la cuenta. Lo segundo solo se ve al llamar `met_app_deploy`. **Qué hacer:** Minúsculas, números y guiones; empieza por letra; de 3 a 40 caracteres. Si está tomado, elige otro.

#### manifest_id_changed

El `id` no es el de la primera versión de la app. **Qué hacer:** Vuelve a poner el que dice el `hint`: no cambia entre versiones.

#### permissions_invalid

Una operación está repetida o hay demasiados permisos. **Qué hacer:** Deja una entrada por operación y solo las que la app usa.

#### action_unknown

El `use` de una acción no existe. **Qué hacer:** Usa uno de los que trae el `hint`.

#### not_available

El campo existe, pero todavía no está disponible en la cuenta. **Qué hacer:** Quítalo de `meteor.json` y dile a la persona que se habilita por cuenta.

#### data_change_unsafe

El cambio en `data` puede dejar sin cumplir lo que la app ya guardó: quita o endurece un campo, cambia su tipo, quita una opción o cambia `access`. Se mira al subir, contra la última versión aprobada. **Qué hacer:** Si es a propósito, sube `schema_version` y pon `"migration": "keep"`: nada se borra, y lo guardado se revisa al volver a escribirlo. Si no, deja el campo como estaba.

#### operation_unknown

La operación no está en el catálogo. **Qué hacer:** Usa una de `met_app_search_operations`. Si no está la que necesitas, díselo a la persona.

### Archivos del paquete

#### entry_not_found

El paquete no trae el archivo que dice `entry`. **Qué hacer:** Revisa que `entry` sea la ruta exacta dentro de la carpeta construida.

#### file_rejected

Un archivo no se puede publicar por su ruta o su extensión. **Qué hacer:** Quítalo o cámbialo. El `hint` trae las extensiones permitidas.

#### file_content_mismatch

El contenido de un video no es MP4 aunque su extensión lo diga. **Qué hacer:** Expórtalo de nuevo como MP4 (H.264 con audio AAC).

#### path_reserved

Un archivo está bajo una ruta reservada: `__meteor/`, `_next/`, `_static/` o `api/`. **Qué hacer:** Muévelo a otra carpeta.

#### secret_detected

Un archivo trae algo que parece una llave o credencial. **Qué hacer:** Quítala. Si es real, dile a la persona que la revoque en su proveedor.

#### network_not_allowed

La app carga un archivo de otro dominio o llama a otra dirección. Desde el HTML es error; desde el CSS o el JavaScript es aviso, y el host lo bloquea igual. **Qué hacer:** Mete el archivo en el paquete, o usa la puerta de datos.

#### path_absolute

Aviso: el HTML o el CSS pide un archivo propio desde la raíz (`/assets/…`). Donde la app se sirve dentro de una carpeta, ese archivo no carga. **Qué hacer:** Usa rutas relativas (`./assets/app.js`). En Vite es `base: './'`.

#### polling_too_fast

Aviso: la app consulta por reloj con menos de cinco minutos entre consultas. **Qué hacer:** Consulta al abrir la app o cuando la persona lo pida.

#### install_file_invalid

Un archivo de `meteor/collections/` o `meteor/flows/` no tiene la forma. **Qué hacer:** El `param` dice cuál y dónde: [flujos-y-archivos.md](flujos-y-archivos.md#lo-que-la-app-trae-para-instalar).

#### flow_step_not_allowed

Un flujo del paquete trae un paso, un disparador o una referencia que una app no puede traer. **Qué hacer:** Quita ese paso, o declara el flujo en `flows` sin traerlo: la cuenta enlaza el suyo.

#### flow_uses_ai

Un flujo del paquete usa inteligencia artificial. **Qué hacer:** Quita ese nodo, o que la cuenta enlace un flujo suyo.

#### deploy_empty

La carpeta no trae ningún archivo. **Qué hacer:** Construye la app antes de validar o subir.

#### deploy_too_many_files

La app trae más archivos de los permitidos. **Qué hacer:** Junta o quita archivos hasta quedar en 2.000 o menos.

#### deploy_too_large

La app pesa demasiado ya descomprimida. **Qué hacer:** Reduce imágenes y videos hasta quedar en 200 MB o menos.

### Subida

#### bundle_summary_invalid

`file_count`, `total_bytes` o `zip_sha256` tienen mala forma. **Qué hacer:** Cópialos tal cual de `subir.mjs <carpeta> --resumen`.

#### bundle_too_large

El paquete pasa de 50 MB, o la app pasa de 2.000 archivos o 200 MB descomprimida. **Qué hacer:** Reduce imágenes y videos.

#### app_installed_from_partner

La app se instaló desde otra cuenta. Sale al subir y al enviar a revisión. **Qué hacer:** Sus versiones llegan desde allí: trabaja en la app de la cuenta de prueba.

#### deploy_in_progress

Hay otra subida abierta para esta app. **Qué hacer:** Si es del mismo paquete y el mismo manifiesto, repetir `met_app_deploy` da otra dirección. Si vuelve a salir, el paquete ya llegó o es otro: mira `met_app_status` o espera a que venza, diez minutos desde que se creó la versión.

#### upload_not_found

La dirección de subida no existe o ya se usó. **Qué hacer:** Llama otra vez `met_app_deploy` y usa la nueva.

#### upload_expired

La dirección de subida venció. La hora está en `upload.expires_at`. **Qué hacer:** Llama otra vez `met_app_deploy` y usa la nueva.

#### upload_busy

Hay otras subidas en curso. **Qué hacer:** Espera unos segundos y repite la subida con la misma dirección.

#### content_length_required

La subida llegó sin `Content-Length`. **Qué hacer:** Sube con `subir.mjs`, que lo manda.

#### bundle_missing

La subida llegó sin el zip. **Qué hacer:** Sube con `subir.mjs`.

#### zip_invalid

El zip está dañado o no es un zip. **Qué hacer:** Ármalo con `subir.mjs`.

#### zip_size_mismatch

Un archivo del zip no pesa lo que el zip declara. **Qué hacer:** Ármalo con `subir.mjs`.

#### zip_hash_mismatch

El zip no es el que se declaró. **Qué hacer:** La carpeta cambió: repite `--resumen`, `met_app_deploy` y la subida.

#### bundle_mismatch

El número de archivos o los bytes no son los declarados. **Qué hacer:** Repite `--resumen`, `met_app_deploy` y la subida.

#### deploy_files_rejected

El paquete trae archivos que no se pueden publicar. **Qué hacer:** Quita los que dice `errors[]`.

#### deploy_upload_failed

Meteor no pudo guardar un archivo. **Qué hacer:** Prepara otra versión con `met_app_deploy` y sube otra vez.

#### deploy_not_uploading

Esa versión ya recibió su paquete. **Qué hacer:** Mira su estado con `met_app_status`.

#### deploy_failed

La versión falló. El mensaje dice por qué. **Qué hacer:** Corrige la causa y prepara una versión nueva.

### Envío a revisión

#### confirm_required

Falta `confirm: true`. **Qué hacer:** Pregúntale a la persona y mándalo solo con su sí.

#### deploy_not_found

No hay una versión con ese `deploy_id` en la app. **Qué hacer:** Busca el `deploy_id` con `met_app_status`.

#### deploy_not_ready

La versión no terminó de subir o falló. **Qué hacer:** Mira `met_app_status`. Si falló, sube una nueva.

#### publish_needs_person

Esa versión la tiene que aprobar una persona. No cambió nada. **Qué hacer:** Envíala con `met_app_submit` y dile por qué: el mensaje trae los motivos.

#### publish_consent_required

La conexión es de antes de que se pudiera publicar así. **Qué hacer:** Pídele que vuelva a conectar `meteor-apps` y lo acepte en la pantalla de Meteor.

#### publish_permission_required

La persona no tiene «Publicar sitios» en la cuenta real. **Qué hacer:** Se lo da quien administra la cuenta.

#### publish_not_available

En esa cuenta no se publica desde aquí. **Qué hacer:** Usa `met_app_submit`.

#### builder_connection_required

Solo se publica con la conexión de `meteor-apps`, a nombre de la persona. **Qué hacer:** No uses otra llave ni otra sesión.

#### deploy_returned

Una persona devolvió esa versión, y no se envía otra vez. **Qué hacer:** Mira `returned` en `met_app_status`: `texto_no_confiable.reason` dice qué corregir. Sube una versión nueva.

#### already_in_review

La versión ya se envió o ya se aprobó. **Qué hacer:** No hay nada que repetir.

#### app_needs_extended_scope

Lo ve la persona al aprobar: la app usa algo que esa cuenta no tiene. Todavía no están en ninguna cuenta real: recuperar lo borrado, las acciones `ai.summarize`, `ai.classify`, `ai.ask_met`, `payments.link`, `payments.status`, `items.create` e `items.update`, correr un flujo cuando cambia un registro (`on`), y aprobar publicaciones. Se habilita por cuenta: guardar con `data`, cambiar, borrar, buscar, filtrar, sumar, `me.get`, `schema.get`, `usage.get`, fotos, correr flujos, pedir acciones, consultar una conexión y traer colecciones o flujos. No se aprobó ni se cambió nada, y el mensaje dice qué falta. **Qué hacer:** Dile que use la app en su cuenta de prueba. Si lo que falta se habilita por cuenta, que lo pida en Soporte, dentro de Meteor; lo demás no lo puede encender Soporte. No hay que subirla otra vez. Quita eso de la app solo si la persona prefiere usarla sin ello.
