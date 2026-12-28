# Flujos y archivos: lo que Meteor hace por la app

**Se habilita por cuenta.** Si `met_app_validate` responde `not_available` en `/flows`, la cuenta no lo tiene: quita el campo y dile a la persona.

## Contenido

- [Correr un flujo](#correr-un-flujo)
- [La entrada](#la-entrada)
- [Repetir sin correr dos veces](#repetir-sin-correr-dos-veces)
- [Cuando cambia un registro](#cuando-cambia-un-registro)
- [Archivos](#archivos)
- [Miniaturas, PDF, descargas, enlaces y pantallas](#miniaturas-pdf-descargas-enlaces-y-pantallas)
- [Traer un Excel y sacar los datos](#traer-un-excel-y-sacar-los-datos)
- [Lo que la app trae para instalar](#lo-que-la-app-trae-para-instalar)
- [Errores](#errores)
- [Los topes](#los-topes)

## Correr un flujo

La app no tiene servidor. Un flujo de Meteor sí corre en el servidor: valida, calcula, escribe, llama a otro sistema con su llave o avisa por WhatsApp. La app lo pide por su nombre; **cuál flujo de la cuenta es lo escoge quien aprueba**.

En `meteor.json`:

```json
"flows": [
  { "name": "confirmar-reserva", "reason": "Avisar por WhatsApp que la reserva quedó", "input": { "reserva": { "type": "number", "required": true } } }
]
```

En la app:

```js
const r = await window.meteor.flows.run('confirmar-reserva', { reserva: 125 }, { idempotencyKey: 'reserva-125' });
if (r.status === 'ok') mostrar(r.output);
else esperar(r.run_id); // 'running': pasó de 20 segundos y sigue
```

- `output` es lo que dejó el nodo «Resultado» del flujo: si es JSON, ya viene como valor; si no, como texto. Sin ese nodo, `null`.
- Con `running`, pregunta después con `await window.meteor.flows.result(run_id)`, cuando la persona toque un botón o al volver a abrir. No preguntes en un ciclo.
- Un flujo que falló lanza `flow_failed`, con `error.run_id`. El detalle lo ve la cuenta en Meteor, no la app.
- Un flujo con inteligencia artificial no se puede enlazar todavía.

## La entrada

En el flujo llega en `@{trigger.input.<campo>}`. Los tipos son `text`, `number`, `boolean`, `date` (`2027-01-31`) y `datetime` (con zona: `2027-01-31T15:00:00-05:00`). Un campo que no declaraste, o de otro tipo, se rechaza antes de correr.

**Prefiere números, fechas y opciones al texto.** Si declaras un `text` y el flujo guarda en una colección, un contacto, una nota, una tarea o un mensaje, quien aprueba tiene que dar un permiso aparte: los Mets de la cuenta podrían leer lo que escribió cualquiera. Si el texto ya está guardado, manda su `id`.

## Repetir sin correr dos veces

Con la misma `idempotencyKey` y los mismos datos, el flujo no corre otra vez: responde cómo va el primero. Usa algo que identifique la acción (`reserva-125`), no la hora. Si no la mandas, el kit pone una y la devuelve en `error.idempotency_key`: úsala para reintentar. De 8 a 128 letras, números, guiones o guiones bajos.

**La llave de un flujo vale por persona:** si dos tocan a la vez, corre dos veces. Si no debe, marca primero el registro con su `version`, como en [avisar por WhatsApp](avisar-por-whatsapp.md). La de una [acción](acciones.md) vale para toda la app.

## Cuando cambia un registro

Un flujo puede correr solo cuando alguien del equipo guarda, cambia o borra un registro de la app, sin que la pantalla lo pida. Se habilita aparte: si `met_app_validate` responde `not_available` en `/on`, la cuenta no lo tiene. Por ahora solo corre en cuentas de prueba.

```json
"flows": [{ "name": "avisar-bodega", "reason": "Avisar que entró un pedido" }],
"on": [{ "type": "pedido", "event": "created", "run": "avisar-bodega" }]
```

- `type` es uno de `data.types`; `event`, `created`, `updated` o `deleted`; `run`, un flujo de `flows` sin datos obligatorios en su `input`. Hasta 10 por app. Quien aprueba lo lee y escoge cuál flujo es.
- El flujo recibe qué cambió, **nunca los datos**: `@{trigger.input.record_id}`, `@{trigger.input.record_ids}` (hasta 200), `@{trigger.input.count}`, `@{trigger.input.type}` y `@{trigger.input.event}`. Todavía no hay un paso que lea el registro: sirve para avisar «entró el pedido 125», no para decir de quién es.
- **Arranca en el minuto siguiente,** no al instante. Lo que la misma persona cambió en ese rato llega junto, en una sola corrida: usa `record_ids`, no solo `record_id`. Dos cambios seguidos al mismo registro pueden ser una corrida.
- Corre con los permisos de quien hizo el cambio. Si esa persona ya no está, la app se quitó o el flujo no está enlazado, no corre y no se guarda para después.
- Por cuenta salen hasta 1.000 registros por minuto y 500 corridas al día; el resto espera hasta 24 horas. Ese cupo va aparte del de `flows.run`: un cargue grande no frena los botones de la app. Un mismo registro despierta el mismo flujo máximo 10 veces en una hora: así un ciclo se detiene solo.
- No lo despiertan `records.create`, que no tiene tipo; recuperar un registro borrado; ni lo que guarda un cliente final.
- `npm run probar` no lo imita: pruébalo en la cuenta de prueba.

## Archivos

```js
const foto = await window.meteor.files.pick({ accept: ['image/*'], max: 5 * 1024 * 1024 });
// { ref, name, type, size }: guarda `ref` en tu registro
const archivo = await window.meteor.files.open(foto.ref);
imagen.src = archivo.dataUrl; // solo en imágenes; `archivo.blob` siempre
```

- **Declara en `data` un campo de tipo `file`** y guarda ahí el `ref`. Sin él, `pick` falla con `file_not_declared`; con él, quien aprueba lee que la app recibe fotos o documentos.
- Meteor abre su propia ventana; en el celular ofrece la cámara. Llámalo desde un botón. Si la persona cancela, lanza `cancelled`: deja la pantalla como estaba.
- `max` va en bytes. El tope es 10 MB.
- `accept` es una lista; con un solo tipo también sirve el texto.
- Tipos: JPG, PNG, WebP, GIF, HEIC, PDF, CSV, TXT, XLSX y DOCX. Los navegadores fuera de Safari no pintan HEIC.
- La app nunca recibe una dirección. `URL.createObjectURL` no pinta: el host solo deja `data:`. Usa `dataUrl`.
- **Un archivo es de quien lo subió.** Los demás que usan la app lo ven desde que esa persona lo guarda en un registro que no sea de un tipo `owner`. Antes de eso, o si solo está en uno `owner`, a los demás les responde `file_not_found`. Que otra persona escriba el `ref` no lo abre.
- **Un archivo vive mientras un registro de tu app tenga su `ref`.** Si borras ese registro o cambias el archivo por otro, Meteor puede borrarlo desde el día siguiente. Lo mismo si se subió y nunca se guardó. Si dos registros lo comparten, se queda hasta el último. Con `records.restore`, dura lo mismo que la copia del registro: 30 días.
- **Entre escoger y guardar, el archivo se puede ir.** Pasa si en la cuenta se borran los datos de una persona, o si el formulario queda abierto más de un día. Entonces `insert`, `update` o `batch` fallan con `record_invalid`, `file_not_found` en `error.problems` y no se guarda nada: pídele a la persona que lo suba otra vez.
- Guarda `ref` tal cual lo recibes, sin partirlo ni codificarlo.
- Guárdalo en un registro, aunque también lo mandes a una colección o a un flujo: esos no lo conservan. Si `open` responde `file_not_found`, muestra el registro sin archivo.
- No hay cómo borrar un archivo suelto: borra su registro. No le digas a la persona que la foto desaparece en el acto.

## Miniaturas, PDF, descargas, enlaces y pantallas

Se habilita por cuenta, aparte de los archivos. Sin eso responde `not_available`.

```json
"documents": [{ "name": "recibo", "template": "receipt", "title": "Recibo de pago", "reason": "Entregarle al cliente su recibo" }],
"links": [{ "host": "wa.me", "reason": "Escribirle al cliente por WhatsApp" }]
```

```js
// En una lista, siempre miniaturas: hasta 24 por pedido, en el mismo orden. `dataUrl` es null si no se pudo.
const fotos = await window.meteor.files.thumbs(visitas.map((v) => v.data.foto));

const pdf = await window.meteor.files.pdf('recibo', {
  number: 'R-0042', date: '2027-01-31', to: { name: 'Ana Pérez', lines: ['Calle 10 # 5-20'] },
  fields: [{ label: 'Forma de pago', value: 'Transferencia' }],
  table: { columns: ['Servicio', 'Cantidad', 'Valor'], rows: [['Corte', 1, '$ 45.000']] },
  totals: [{ label: 'Total', value: '$ 45.000' }],
  text: 'Gracias por tu compra.', signature: 'Recibido por',
}); // { ref, name, type, size }: guarda `ref` en un campo `file`
await window.meteor.files.download(pdf.ref);
await window.meteor.links.open('https://wa.me/573001112233');
await window.meteor.screen.share('pedido/125');
const { screen } = await window.meteor.ready; // 'pedido/125' si llegó por ese enlace
```

- **PDF.** Plantillas: `receipt`, `order` y `certificate` (acostado y centrado). Todos los campos son opcionales; uno que no existe se rechaza. El nombre, el logo y el color son los de la empresa y no se cambian desde la app. Es texto: nada de HTML, imágenes ni emojis. `date` es un día. `language: 'en'` pone las palabras fijas en inglés. No es una factura electrónica: no lo presentes como una.
- **Cada `pdf` crea un archivo.** Guarda su `ref` y reúsalo; no lo armes otra vez para verlo.
- **`download`, `links.open` y `screen.share` abren una ventana de Meteor** y la persona decide. Llámalos desde un botón. Si cancela, lanzan `cancelled`; a la tercera seguida, `rate_limited`.
- **Enlaces.** Solo `https` y solo a un `host` de `links`, exacto: `wa.me` no incluye `api.wa.me`. No pongas en la dirección datos que ese sitio no deba conocer.
- **Pantallas.** `screen` lleva letras sin tilde, números y `/ _ = & . -`, hasta 200. Usa el `id` del registro, nunca un nombre, un correo ni un teléfono. Quien lo abre pasa por los permisos de siempre: si no puede usar la app, no entra. Cualquiera puede escribir ese texto en la dirección: úsalo solo para saber qué mostrar, no como permiso, y si el registro no aparece, muestra el inicio.

## Traer un Excel y sacar los datos

Se habilita por cuenta, y se pide en Soporte: donde falta, lanzan `not_available`. No escribas un lector de Excel ni un cargador: Meteor ya lo trae.

```js
const r = await window.meteor.files.importRecords('clase'); // { imported: 128, already: 0, failed: 5, undone: 0 }
if (r.imported + r.undone > 0) recargarLaLista();
await window.meteor.files.exportRecords('clase'); // { downloaded: true }
```

- `importRecords` abre la ventana de Meteor: la persona escoge un `.xlsx`, `.xls` o `.csv`, ve qué columna va a qué campo y confirma. Entran las filas buenas; de las malas ve el número y el motivo, y las descarga para corregirlas.
- El tipo tiene que estar en `data`, y la app necesita `records.insert`. Cada fila cumple lo mismo que `records.insert`: obligatorios, opciones, clave y tope de registros. Ponle a cada campo un nombre parecido al título de su columna: así la une sola.
- Solo crea. Si la clave ya existe, esa fila no entra y lo dice. El mismo archivo dos veces no repite filas: van en `already`.
- La persona puede deshacer lo que trajo, ahí mismo o al volver a abrir la ventana, hasta 7 días después. Se quitan solo las filas que nadie ha cambiado; van en `undone`.
- No trae campos `file` ni `json`. Un `ref` se trae por el número del registro.
- `exportRecords` pide `records.query` o `records.find`. La persona confirma y baja un CSV con lo que ella ve en la app; se puede corregir y volver a traer. Quien no administra las apps necesita que el dueño lo permita, en Empresa › Apps en revisión: hasta entonces la ventana se lo dice y lanza `export_not_allowed`.
- La app nunca recibe el archivo. Llámalos desde un botón. Si la persona cancela, lanzan `cancelled`.

## Lo que la app trae para instalar

Dentro del paquete (con la plantilla, en `public/`):

- `meteor/collections/<nombre>.json`: `{ "kind": "meteor.collection", "schema_version": 1, "name", "description", "fields": [{ "name", "label", "type", "required", "options" }] }`. Tipos: `text`, `number`, `currency`, `email`, `date`, `datetime`, `boolean`, `url`, `select` (con `options`), `image` y `file`.
- `meteor/flows/<nombre>.json`: el JSON que exporta Meteor en la pantalla del flujo, sin cambiarlo. Si lo armas tú con lo que devuelve `met_get_flow`, con la forma que dice «Lo que viaja con la app», en `SKILL.md`. Solo con los pasos de la tabla de abajo. Si `<nombre>` está en `flows`, es el que se propone enlazar; si no, se instala y corre solo.

| Un flujo del paquete puede | No puede |
|---|---|
| Decidir comparando valores del flujo, esperar, repetir, calcular (`data.code`) y responder con «Resultado» | Usar inteligencia artificial, conectores u otros flujos; decidir por un dato del contacto o una variable de la cuenta |
| Leer y escribir registros de una colección que esté en `dependencies`, también la de contactos | Tocar colecciones internas (Mets, habilidades, integraciones) o nombrar algo por su número |
| Llamar a una dirección `https://` con el servidor escrito tal cual | Usar una llave, una firma, una variable de la cuenta o un servidor que se arma al correr |
| Arrancar a mano, con un horario que se entienda, en una fecha o con un cambio en esa colección | Arrancar con mensajes, contactos o webhooks |

Lo demás (mandar un WhatsApp, usar una llave) se declara en `flows` **sin traer el archivo**: la cuenta arma ese flujo y lo enlaza al aprobar. Si no cabe, el error es `flow_step_not_allowed`.

Se crean cuando una persona aprueba. Meteor le muestra con qué arranca cada flujo, qué colecciones lee o cambia, a qué servidores llama y qué les puede mandar; si guarda texto, pide un permiso aparte. Lo que la cuenta ya tenga con ese nombre, o con el de su archivo, se usa como está y no se cambia. Una colección nueva nace oculta para los Mets. Cuando el dueño la muestra, leen números, fechas, opciones y sí o no; el texto, solo de los campos que él abra. Si un Met tiene que leer un estado, que sea `select` y no `text`.

## Errores

| `code` | Qué hacer |
|---|---|
| `not_available`, `permission_required` | La cuenta no lo tiene, o esta persona no puede usar la app. Dilo en la pantalla |
| `flow_not_declared` | Falta en `flows` de `meteor.json`. Es un error de la app |
| `type_unknown` | Falta ese tipo en `data`. Es un error de la app |
| `file_not_declared` | Falta en `data` un campo de tipo `file`. Es un error de la app |
| `document_not_declared`, `document_invalid`, `document_too_long` | Falta en `documents`, o el contenido no tiene la forma. `param` dice el campo. Con muchas filas, arma varios |
| `link_not_allowed`, `link_invalid`, `screen_invalid` | El sitio no está en `links`, o la dirección o la pantalla no tienen la forma. Es un error de la app |
| `flow_not_linked`, `flow_text_not_allowed`, `flow_uses_ai` | Quien administra tiene que escoger o permitir el flujo en Empresa › Apps en revisión. Muestra `error.hint` |
| `input_invalid`, `input_too_large` | Corrige lo que mandas. `param` dice el campo |
| `flow_failed` | El flujo no terminó. Ofrece intentar de nuevo con una llave nueva. Si envía o cobra, no: pudo haber alcanzado a hacerlo ([avisar por WhatsApp](avisar-por-whatsapp.md)) |
| `flow_changed` | Lo estaban actualizando. Reintenta una vez |
| `idempotency_key_reused` | Esa llave ya se usó con otros datos |
| `rate_limited`, `runs_quota_exceeded`, `automation_daily_limit_exceeded` | Llegó a un tope. `error.retry_after`, si viene, son los segundos que faltan |
| `cancelled`, `busy` | La persona canceló, o ya hay otra ventana o demasiados pedidos abiertos |
| `file_type_not_allowed`, `file_too_large`, `files_quota_exceeded`, `file_not_found` | Dilo en la pantalla. `error.hint` trae los tipos que se admiten |
| `timeout`, `unavailable` | Reintenta con la misma `idempotencyKey` |

## Los topes

| Qué | Tope |
|---|---|
| Flujos que declara una app | 20, con 20 campos cada uno |
| Lo que manda la app a un flujo | 32 KB, y 4.000 letras por texto |
| Lo que devuelve un flujo | 256 KB |
| Corridas por minuto | 20 por persona y app; 120 por cuenta |
| Corridas por día | 500 por cuenta, sumando sus apps, salvo que Meteor le haya puesto otro. También cuentan en el tope de tareas del plan |
| Miniaturas | 24 por pedido, a 400 px |
| Documentos y enlaces que declara una app | 10 de cada uno |
| Un PDF | 10 páginas y 2 MB; 64 KB de contenido, 200 filas, 6 columnas, 20 campos y 6 totales |
| Archivos | 10 MB cada uno; 5.000 y 200 MB por app y cuenta |
| Traer un Excel | 5 MB, 2.000 filas y 60 columnas por archivo; 64 KB por fila |
