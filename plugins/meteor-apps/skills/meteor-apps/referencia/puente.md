# El puente: cómo lee y escribe datos una app

## Contenido

- [Cargar el kit](#cargar-el-kit)
- [Los nombres que existen](#los-nombres-que-existen)
- [Datos declarados](#datos-declarados)
- [Flujos](#flujos)
- [Archivos](#archivos)
- [Pantallas que se actualizan solas](#pantallas-que-se-actualizan-solas)
- [Leer una lista](#leer-una-lista)
- [Escribir](#escribir)
- [Registros completos](#registros-completos)
- [Cambiar o quitar un registro](#cambiar-o-quitar-un-registro)
- [Cupos: gana el primero](#cupos-gana-el-primero)
- [Saldos: guarda un corte](#saldos-guarda-un-corte)
- [Aprobar y rechazar](#aprobar-y-rechazar)
- [Textos que escribe la gente](#textos-que-escribe-la-gente)
- [Errores](#errores)
- [Los topes](#los-topes)
- [Moneda, país y hora](#moneda-país-y-hora)
- [Probar sin Meteor](#probar-sin-meteor)
- [Lo que el kit hace solo](#lo-que-el-kit-hace-solo)
- [Lo que no hay](#lo-que-no-hay)

## Cargar el kit

En `index.html`, antes del código de la app:

```html
<script src="/__meteor/kit/v1.js"></script>
```

Lo sirve Meteor desde la misma dirección de la app. No lo copies al paquete: la ruta `/__meteor/` está reservada.

## Los nombres que existen

| Nombre | Qué es |
|---|---|
| `window.meteor.ready` | Promesa. Se cumple con `{ theme, language }` cuando Meteor entregó el acceso. `theme` es `light` o `dark`; `language` es `es` o `en`. Con un enlace a una pantalla, trae también `screen`. Llegan una vez, al abrir: no avisa si la persona cambia el tema después. También se cumple en una app que no declara operaciones |
| `window.meteor.datos.call(operation, input)` | Promesa con la respuesta de una operación. `input` es un objeto: los parámetros de una lectura o los campos de una escritura |
| `window.meteor.flows.run(name, input, options)` y `.result(run_id)` | Corren un flujo de Meteor y preguntan cómo quedó: [Flujos](#flujos) |
| `window.meteor.actions.run(name, input, options)` y `.result(action_id)` | Le piden a Meteor una acción (avisar, agendar, pedir aprobación) y preguntan cómo quedó: [acciones.md](acciones.md) |
| `window.meteor.files.pick(options)` y `.open(ref)` | Piden un archivo a la persona y lo abren: [Archivos](#archivos) |
| `window.meteor.files.importRecords(type)` y `.exportRecords(type)` | Traen un Excel o CSV a los registros de un tipo, y los descargan: [Un Excel](flujos-y-archivos.md#traer-un-excel-y-sacar-los-datos) |
| `window.meteor.files.thumbs(refs)`, `.pdf(name, content)` y `.download(ref)`; `window.meteor.links.open(url)`; `window.meteor.screen.share(screen)` | Miniaturas, un PDF con la marca de la empresa, descargar, abrir un sitio declarado y compartir una pantalla: [cómo](flujos-y-archivos.md#miniaturas-pdf-descargas-enlaces-y-pantallas) |
| `window.meteor.records.watch(types, callback)` | Avisa que cambió un registro, para volver a leer: [Pantallas que se actualizan solas](#pantallas-que-se-actualizan-solas) |

`flows`, `actions`, `files` y `data` se habilitan por cuenta: los tienes si existe `met_app_map`.

Los topes, los errores y lo que la app trae para instalar: [flujos-y-archivos.md](flujos-y-archivos.md).

`call` espera a `ready` por su cuenta. Espera tú a `ready` para aplicar el tema y el idioma antes de pintar.

La app nunca ve ni maneja la credencial, y no tiene cómo saber quién es la persona por otra vía: no se la pidas.

## Datos declarados

Si la app declara `data` en `meteor.json`, Meteor revisa cada registro al guardarlo y puedes filtrar, ordenar y sumar en la base. Úsalo siempre que esté disponible: evita las secciones de más abajo sobre cupos y saldos.

```js
const call = window.meteor.datos.call;

// Filtrar y ordenar, por campos con "index": true. `where` y `order` son texto JSON.
const hoy = await call('records.query', {
  type: 'reserva',
  where: JSON.stringify([['estado', 'eq', 'pendiente'], ['inicio', 'gte', '2027-01-20T00:00:00-05:00']]),
  order: JSON.stringify(['inicio', 'asc']),
  limit: 100,
});

// Contar y sumar, con un grupo.
const porEstado = await call('records.aggregate', {
  type: 'reserva',
  measures: JSON.stringify([['count'], ['sum', 'precio']]),
  group_by: 'estado',
});
// { data: [{ group: 'pendiente', values: { count: 12, sum_precio: 480000 } }], has_more: false }

// Varios cambios, todos o ninguno. Cada uno pide su propio permiso.
await call('records.batch', { operations: [
  { op: 'insert', type: 'movimiento', data: { producto: 7, cantidad: -2 } },
  { op: 'update', id: 7, version: 3, data: { nombre: 'Silla', existencias: 8 } },
] });
```

- Comparadores: `eq`, `in` (hasta 20 valores), `gt`, `gte`, `lt`, `lte` y, en textos, `starts_with`. Hasta 5 condiciones, y se cumplen todas.
- `select` y `ref` admiten `eq` e `in`; `boolean`, `eq`. El valor va con su tipo: un número sin comillas, una fecha y hora con zona. En textos cuentan las mayúsculas y las tildes.
- Con `order` salen solo los registros que tienen ese campo.
- Una página puede venir corta, o vacía, con `has_more: true`: sigue con `next_cursor`, y con el mismo `type`, `where` y `order`.
- `records.aggregate`: `sum` y `avg` van con números; `min` y `max`, también con fechas; `group_by`, con `text`, `select`, `boolean` o `ref`. Vienen los 100 grupos de mayor primera medida. Un grupo sin valor llega en `null`.
- Recorre hasta 100.000 registros y admite 30 llamadas por minuto por persona. Pide todas las medidas en una sola, y guarda el resultado mientras la persona no cambie el filtro. Con `too_many_rows`, pon de primera la condición que deja menos.
- `records.batch`: un mismo registro va una sola vez. Si una operación falla no queda ninguna, y `param` dice cuál: `operations/1/data`.
- `items.query` filtra igual una colección, por cualquier campo de texto, número, fecha, lista o sí/no, sin declararlo. Solo ordena por `id`: `["id","asc"]` o `["id","desc"]`.
- **Dónde funcionan.** Se habilitan por cuenta, las que escriben y las que buscan o suman. `records.restore` todavía no está disponible en ninguna cuenta real; en la de prueba sí. Si a la real le falta alguna, Meteor no deja aprobar la app ahí y dice qué le falta (`app_needs_extended_scope`): no queda a medias. Si dejan de estar habilitadas con la app ya en línea, la llamada falla con `operation_not_granted`. Díselo a la persona antes de construir y otra vez antes de la revisión.
- `me.get` responde `{ data: { id, type, operations } }`. `id` es propio de esta app, no dice quién es, y es el que viene en `created_by`: sirve para «las que creé yo». `operations` es lo que esta persona puede hacer: esconde el botón de lo que no esté.
- `usage.get` responde `{ data: { records: { used, limit }, bytes, runs_today, files_bytes, aggregates_per_minute } }`. Con `limit` en `null` no hay tope puesto. `runs_today` cuenta las de todas las apps de la cuenta y vuelve a cero a las 00:00 UTC.
- `schema.get` responde `{ data: { types, collections: [{ code, name, fields }] } }`: tus tipos y las colecciones que esta persona ve, si pediste `items.list` o `items.query`.
- Cambiar `data` sin romper: agregar un tipo, un campo opcional, una opción o un índice pasa solo. Lo demás pide subir `schema_version` y poner `"migration": "keep"`.

## Flujos

Lo que envía, cobra, consulta otro sistema o necesita una llave va en un flujo de Meteor. La app lo nombra en `flows` de `meteor.json`; quien aprueba dice cuál de su cuenta es.

```js
const r = await window.meteor.flows.run('confirmar-reserva', { reserva: 84 }, { idempotencyKey: 'confirmar-84' });
if (r.status === 'running') {
  // Pasó de 20 segundos. Pregunta cuando la persona toque «Ver cómo quedó», no por reloj.
  const despues = await window.meteor.flows.result(r.run_id);
}
```

- `idempotencyKey`, de 8 a 128 letras, números o guiones: la misma en un reintento, para que no corra dos veces.
- Solo entra lo que declaraste en `input`. Hoy, solo flujos sin inteligencia artificial.
- `flow_not_linked`: quien administra las apps todavía no lo enlazó, en Empresa → Apps en revisión. Dilo en la pantalla.
- `flow_failed`: el flujo no terminó bien. En Meteor se ve qué paso falló.

## Archivos

```js
const foto = await window.meteor.files.pick({ accept: ['image/*'], max: 5_000_000 }); // { ref, name, type, size }
await window.meteor.datos.call('records.insert', { type: 'visita', data: { foto: foto.ref } });
const { dataUrl } = await window.meteor.files.open(foto.ref); // para <img src={dataUrl}>
```

- Meteor abre el selector y guarda el archivo en privado. La app nunca recibe una dirección.
- Guarda `ref` en un campo `file` de `data`: sin declararlo, `pick` falla con `file_not_declared`. `max` va en bytes.
- El archivo vive mientras un registro tenga su `ref`: sin registro, Meteor puede borrarlo desde el día siguiente, o en el momento si se borran los datos de una persona. Guardar un `ref` que ya no está falla con `record_invalid` y `file_not_found` en `error.problems`: pide subirlo otra vez.
- `open` trae `{ ref, name, type, size, blob, dataUrl }`. `dataUrl` viene solo en imágenes. Abre las que se ven, no todas al cargar.

## Pantallas que se actualizan solas

Para una cocina, un tablero de turnos o cualquier pantalla donde otra persona guarda lo que tú muestras:

```js
async function refrescar() {
  const { data } = await window.meteor.datos.call('records.query', { type: 'pedido', limit: 100 });
  pintar(data);
}
await refrescar();
const dejar = window.meteor.records?.watch('pedido', refrescar); // o ['pedido', 'mesa'], o '*'
```

- El aviso no trae el dato: solo llama a tu función para que vuelva a leer. Con pocas pantallas se llama a los 3 segundos de guardar, o a los 6 si vienen varios cambios seguidos; con 40 abiertas, a los 9 o a los 18.
- Se habilita por cuenta. Donde no está, o si se cae la conexión, la función no se llama y la app sigue como sin esto: haz tú la primera lectura y deja un botón para actualizar.
- Con la pestaña oculta no se llama; al volver, una vez. Después de un corte también se llama.
- Si la lectura falla, deja en pantalla lo que ya tenías.
- **No guardes nada dentro de esa función:** guardar es otro cambio, y la app se llamaría a sí misma sin parar.
- Avisa de los registros de la app (`records.*`). No avisa de contactos, citas ni colecciones.
- No pidas `records.aggregate` cada vez que te avisan: admite 30 por minuto por persona y 120 entre todas, y la pantalla se demora. Saca el total de las filas que leíste solo si la respuesta trae `has_more: false`. Si hay más, pide la suma aparte, máximo una vez por minuto.
- No la combines con `setInterval`: preguntar por reloj gasta de las 120 llamadas por minuto y no llega antes.

## Leer una lista

```js
const { theme, language } = await window.meteor.ready;

const pagina = await window.meteor.datos.call('contacts.list', { limit: 50 });
// { data: [...], has_more: true, next_cursor: '…' }

if (pagina.has_more) {
  await window.meteor.datos.call('contacts.list', { limit: 50, starting_after: pagina.next_cursor });
}
```

- `next_cursor` es opaco: se pasa tal cual en `starting_after`. No es el `id` de la última fila: con un `id`, la segunda página falla con `param_invalid`. Ese error no se ve en una cuenta con pocos datos.
- En la última página `has_more` es `false` y `next_cursor` no viene.
- Una lista vacía sin error significa «no hay datos».
- Un parámetro de lectura es texto, número o sí/no. Uno que la operación no declara responde `param_unknown`.
- Ignora los campos que no conozcas: pueden aparecer nuevos.

Qué operaciones hay, con sus parámetros y campos: [operaciones.md](operaciones.md).

## Escribir

Se llama igual, con los campos de la operación:

```js
await window.meteor.datos.call('records.create', { data: { tipo: 'visita', contact_id: 21 } });
// { data: { id: 84, created_at: '2027-01-20T15:04:05.123456Z' } }
```

- `records.create` funciona en la cuenta de prueba y en la real. `records.insert`, `records.update`, `records.delete` y `records.batch` se habilitan por cuenta: donde faltan, la app que las pide no se puede aprobar. `records.restore`, y aprobar o rechazar publicaciones, todavía no están disponibles en ninguna cuenta real. En una app que ya estaba en línea, aprobar y rechazar fallan con `confirmation_denied` y `error.reason` en `operation_not_granted`. Si a la persona le falta el permiso o la cuenta está en solo lectura, `records.create` falla con `operation_not_granted`. En todos esos casos muestra los datos y di que esa acción no está disponible.
- El kit repite por su cuenta una escritura cuya respuesta se perdió, sin duplicarla. No la repitas tú sin que la persona lo pida.

## Registros completos

Se habilitan por cuenta. **Si `met_app_search_operations` devuelve `records.find`, usa estas cuatro** y sáltate las tres secciones que siguen: son para cuando no están.

| Operación | Qué hace |
|---|---|
| `records.insert` | Guarda con un `type` y, si quieres, una `key` que no se repite dentro de ese tipo |
| `records.find` | Busca por `type`, o por `type` y `key`. 100 por página |
| `records.update` | Reemplaza `data` completo, solo si la `version` es la que leíste |
| `records.delete` | Borra para siempre, solo si la `version` es la que leíste. Libera la clave y el lugar |
| `records.restore` | Con ese permiso, borrar guarda una copia 30 días y esta la devuelve con su mismo `id`: [deshacer un borrado](#deshacer-un-borrado) |

**Un cupo se vende una sola vez.** La clave es el cupo. Si dos personas la piden a la vez, una la guarda y la otra recibe `key_taken`:

```js
// turnos.js
export async function reservar(turno, cupo, contact_id) {
  for (let puesto = 1; puesto <= cupo; puesto += 1) {
    try {
      const { data } = await window.meteor.datos.call('records.insert', { type: 'reserva', key: `${turno}#${puesto}`, data: { turno, contact_id } });
      return data.id;
    } catch (e) {
      if (e.code !== 'key_taken') throw e; // ese puesto ya es de otra persona: prueba el siguiente
    }
  }
  return null; // lleno
}

export async function cancelar(turno, puesto) {
  const { data } = await window.meteor.datos.call('records.find', { type: 'reserva', key: `${turno}#${puesto}` });
  if (data[0]) await window.meteor.datos.call('records.delete', { id: data[0].id, version: data[0].version });
}
```

**Un saldo es un registro que se cambia**, no una lista de movimientos que se llena. Si otra persona lo cambió entre tu lectura y tu escritura, `version_conflict`: lee otra vez y vuelve a calcular:

```js
// inventario.js
export async function mover(producto, cantidad) {
  for (let intento = 0; intento < 5; intento += 1) {
    const { data } = await window.meteor.datos.call('records.find', { type: 'producto', key: producto });
    const actual = data[0];
    const existencias = (actual?.data.existencias ?? 0) + cantidad;
    if (existencias < 0) return null; // no alcanza
    try {
      if (actual) await window.meteor.datos.call('records.update', { id: actual.id, version: actual.version, data: { ...actual.data, existencias } });
      else await window.meteor.datos.call('records.insert', { type: 'producto', key: producto, data: { existencias } });
      return existencias;
    } catch (e) {
      if (e.code !== 'version_conflict' && e.code !== 'key_taken') throw e; // otra persona ganó: vuelve a leer
    }
  }
  throw new Error('Muchas personas lo están cambiando. Inténtalo de nuevo.');
}
```

- Declara en `permissions` solo las que usas. Cada una pide su permiso en Meteor: a quien no lo tenga, `operation_not_granted`. Que la pantalla sirva también para esa persona.
- `type` va en minúsculas, sin espacios, hasta 40 caracteres. `key`, hasta 200. Ninguno de los dos cambia después: para eso, borra y guarda de nuevo.
- `records.update` reemplaza `data` entero: manda también lo que no cambió.
- Borrar no tiene papelera, salvo que pidas `records.restore`. Pide confirmar en la pantalla. Sin ese permiso, Meteor guarda quién borró y cuándo, no el contenido.
- No pongas en `type` ni en `key` un nombre, un teléfono ni un correo.
- Si necesitas el historial de movimientos, guárdalo aparte con su tipo y borra lo viejo: es lo que vuelve a llenar los 10.000.
- `records.list` trae también estos registros, sin su tipo ni su clave. Un registro que guardó `records.create` no tiene tipo: `records.find` no lo encuentra, pero se cambia y se borra por su `id`, con la versión 1 si nunca ha cambiado.

### Deshacer un borrado

Se habilita por cuenta: úsalo solo si `met_app_search_operations` devuelve `records.restore`. Decláralo junto a `records.delete`. Desde ahí, borrar guarda una copia durante 30 días, las últimas 500 de la app:

```js
const { data: borrado } = await window.meteor.datos.call('records.delete', { id, version });
await window.meteor.datos.call('records.restore', { id: borrado.id }); // el mismo `id`, con una versión más
```

- Guarda el `id` que devolvió el borrado: no hay una lista de lo borrado.
- Si es un dato personal que alguien pidió quitar, borra con `forever: true`: no deja copia, y olvida la de algo que ya habías borrado.
- `key_taken`: otro registro tomó su clave. `not_found`: pasó el plazo o se borró para siempre.

## Cambiar o quitar un registro

Con `records.create` y `records.list` solas no hay cómo editar ni borrar. Se guarda otro registro con la misma clave, y vale el más nuevo:

```js
await call('records.create', { data: { tipo: 'meta', clave: 'enero', valor: 80, activo: true } });
await call('records.create', { data: { tipo: 'meta', clave: 'enero', valor: 95, activo: true } });  // la cambia
await call('records.create', { data: { tipo: 'meta', clave: 'enero', activo: false } });            // la quita
```

- `records.list` los trae del más nuevo al más viejo: de cada `tipo` y `clave`, usa el primero que aparezca y no lo muestres si dice `activo: false`.
- No busca por `clave` ni por `tipo`: para conocer el estado hay que leer todas las páginas.
- «Quitar» solo lo esconde. El registro anterior sigue guardado y sigue contando para el tope de 10.000. No le digas a la persona que se borró.
- Cada cambio gasta un registro. Guarda cuando la persona termina, no en cada tecla ni en cada paso de una barra.

## Cupos: gana el primero

Contar los que hay y después guardar deja pasar a dos personas a la vez: las dos cuentan antes de que la otra guarde. Al revés sí sirve: guarda, vuelve a leer y mira tu puesto. Los registros tienen un solo orden, el de su `id`, y es el mismo para todos.

```js
// cupos.js
export async function leerRegistros() {
  const todos = [];
  let cursor;
  do {
    const p = await window.meteor.datos.call('records.list', { limit: 100, starting_after: cursor });
    todos.push(...p.data);
    cursor = p.next_cursor;
  } while (cursor);
  return todos;
}

/** Las reservas que valen en un turno, de la primera a la última. Las que pasan del cupo no valen. */
export function reservasDe(registros, turno, cupo) {
  const canceladas = new Set(registros.filter((r) => r.data.tipo === 'cancela').map((r) => r.data.reserva));
  return registros
    .filter((r) => r.data.tipo === 'reserva' && r.data.turno === turno && !canceladas.has(r.id))
    .sort((a, b) => a.id - b.id)
    .slice(0, cupo);
}

export async function reservar(turno, cupo, contact_id) {
  const { data } = await window.meteor.datos.call('records.create', { data: { tipo: 'reserva', turno, contact_id } });
  if (reservasDe(await leerRegistros(), turno, cupo).some((r) => r.id === data.id)) return true;
  await window.meteor.datos.call('records.create', { data: { tipo: 'cancela', reserva: data.id } });
  return false; // otra persona llegó antes
}
```

- Pinta siempre lo que sale de `reservasDe`, no lo que respondió `reservar`: si dos personas guardan en el mismo instante, por unos milisegundos una puede no ver a la otra. Al volver a leer, las dos ven lo mismo.
- No lo uses donde un doble cueste dinero o no tenga arreglo. Dile a la persona que ahí hace falta alguien que confirme.
- Para una cita en la agenda de Meteor no hagas esto: `bookings.list` la lee, y la acción [`bookings.create`](acciones.md#bookingscreate) aparta sin que se cruce, si la cuenta tiene acciones.

## Saldos: guarda un corte

No hay sumas ni conteos: un saldo sale de leer todos los movimientos. Con 10.000 son 100 llamadas, y el tope es de 120 por minuto: la segunda vez que se abre en ese minuto, espera o falla. Guarda de vez en cuando un corte con los saldos hasta un `id`, y para de leer al llegar a él:

```js
// saldos.js
export async function leerSaldos() {
  const movimientos = [];
  let corte;
  let cursor;
  do {
    const p = await window.meteor.datos.call('records.list', { limit: 100, starting_after: cursor });
    for (const r of p.data) {
      if (r.data.tipo === 'corte') corte ??= r.data;
      if (r.data.tipo === 'movimiento') movimientos.push(r);
    }
    cursor = p.next_cursor;
    if (corte && p.data.at(-1).id <= corte.hasta) break;
  } while (cursor);

  const nuevos = movimientos.filter((r) => !corte || r.id > corte.hasta);
  return { saldos: sumar(corte?.saldos, nuevos), base: corte?.saldos, nuevos };
}

function sumar(base, movimientos) {
  const saldos = { ...base };
  for (const { data } of movimientos) saldos[data.producto] = (saldos[data.producto] ?? 0) + data.cantidad;
  return saldos;
}

/** Llámala después de guardar un movimiento: hace un corte cada 200. */
export async function cortarSiHaceFalta() {
  const { base, nuevos } = await leerSaldos();
  if (nuevos.length < 200) return;
  // El último minuto queda fuera del corte: un movimiento que se está guardando podría no verse todavía.
  const limite = Date.parse(nuevos[0].created_at) - 60_000;
  const firmes = nuevos.filter((r) => Date.parse(r.created_at) <= limite);
  if (firmes.length < 200) return;
  await window.meteor.datos.call('records.create', { data: { tipo: 'corte', hasta: firmes[0].id, saldos: sumar(base, firmes) } });
}
```

- El corte acorta la lectura, no el espacio: cada movimiento sigue contando para los 10.000 registros, y no hay cómo borrarlos. A 50 movimientos por día, la app se llena en 200 días. Haz esa cuenta con la persona **antes** de construir, y dísela.
- Si los movimientos ya viven en una colección de Meteor, léelos de ahí con `items.list`: no gastan registros de la app.

## Aprobar y rechazar

`feed.drafts.approve` y `feed.drafts.reject` no las decide la app sola: las confirma la persona en un diálogo de Meteor.

```js
await window.meteor.datos.call('feed.drafts.reject', { id, expected_hash, reason_code: 'dato_incorrecto' });
```

1. El kit le manda a Meteor un `confirm.request` con cuatro datos de tu llamada y ninguno más: `operation`, `id`, `expected_hash` (el `content_hash` que devolvió `feed.drafts.list`) y, solo al rechazar, `reason_code`. El kit agrega `confirm_id`, un número propio con el que reconoce la respuesta de cada pedido.
2. Meteor lee la pieza en su base y muestra el diálogo. Un título, un comentario o una explicación que mande la app no aparece ahí.
3. Si la persona acepta, Meteor le responde al kit con un permiso de un solo uso y el kit hace la escritura. Si no, `call` falla con `confirmation_denied`.

- `confirm.request` lo manda el kit. No lo mandes tú, no dibujes una copia del diálogo y no mandes `confirmation`: la pone el kit.
- `reason_code` es uno de `no_es_el_tono`, `dato_incorrecto`, `imagen_no_sirve`, `no_publicar_ahora` u `otro`. No hay campo para escribir el motivo.
- Hay una confirmación a la vez y dura 10 minutos como máximo: una segunda falla con `error.reason` en `busy`, y la vencida, en `timeout`. Al vencer, Meteor cierra el diálogo y le avisa a la persona; puedes volver a pedirla cuando toque el botón. No llames en ciclo para aprobar varias piezas.
- Si la persona cancela tres veces seguidas, Meteor deja de mostrar el diálogo hasta que abra la app de nuevo, y `error.reason` llega en `rate_limited`. Pasa lo mismo, por unos minutos, con más de 60 pedidos en 10 minutos. Pide confirmar solo cuando la persona toca el botón de esa pieza.

## Textos que escribe la gente

**Ningún Met lee el texto libre que guarda una app.** Lo que la app guarda con `records.create`, los comentarios y los textos de `meteor.json` no los lee ningún Met. Los de `meteor.json` sí los ve la persona que aprueba la app. **Hay dos excepciones, y quien aprueba permite cada una aparte:** el nombre y el correo de un cliente que la app cree con `contacts.find_or_create`, que quedan en su ficha y por eso son cortos; y un `text` que mandes a un flujo que lo guarda en una colección, un contacto, una nota, una tarea o un mensaje.

- No le digas a la persona que un Met va a leer, responder o seguir lo que escriba en la app.
- No construyas una app que dependa de eso, por ejemplo un campo de «instrucciones para el Met».
- El motivo de un rechazo llega a Meteor solo como un código de una lista cerrada: `reason_code`.

## Errores

`call` y `ready` rechazan con un error que trae `status`, `code`, `message`, `param` y `request_id`.

| `code` | Qué hacer |
|---|---|
| `timeout` | Meteor no respondió: la app se abrió fuera de Meteor o se perdió la conexión. Pide cerrar la app y abrirla de nuevo desde Meteor |
| `unavailable` | Meteor no pudo entregar el acceso a la app. Pide cerrar la app y abrirla de nuevo desde Meteor |
| `network_error` | No se llegó a la puerta de datos. Ofrece reintentar. Si era una escritura pudo quedar guardada: vuelve a leer la lista antes de ofrecer repetirla |
| `operation_not_granted` | La operación no está en `permissions` de `meteor.json`, la persona no tiene ese permiso en Meteor, o la app está en solo lectura (la cuenta o la suscripción no están al día, o el partner que la instaló perdió su acuerdo). Dilo en la pantalla |
| `confirmation_denied` | No se confirmó en Meteor y esta llamada no cambió nada. `error.reason` dice por qué. `operation_not_granted`: di que la acción no está disponible. `already_decided`, `content_changed` o `not_found`: vuelve a leer la lista. Con otro motivo, deja la pantalla como estaba |
| `confirmation_required` | El permiso venció o ya se usó, y el kit ya pidió otro una vez. Ofrece repetir la acción con un botón |
| `already_decided`, `content_changed`, `not_found` | La pieza ya tiene decisión, cambió o no existe en esta cuenta. Vuelve a leer la lista. En `items.list`, `not_found` es una colección que no existe, que la persona no ve o que su cuenta no le ha marcado a la app. Una app que instala un partner no lee ninguna hasta que la cuenta escoja cuáles: dile a la persona que lo haga en Empresa › Apps en revisión |
| `key_taken` | Otra persona guardó esa clave primero. No es un fallo: di que ya está tomado, o prueba la siguiente |
| `version_conflict` | El registro cambió desde que lo leíste, y no se tocó. Vuelve a leerlo y decide otra vez |
| `record_invalid` | El registro no cumple lo que declaraste en `data`, y no se guardó. `error.problems` trae hasta cinco, uno por campo: `field`, `code`, `expected` y `hint`. Es un error de la app, o un dato que la persona escribió mal: enséñale el campo |
| `type_unknown`, `field_not_indexed`, `too_many_rows` | Errores de la app. El mensaje dice qué cambiar en `data` de `meteor.json` o en la consulta |
| `file_not_declared` | Falta en `data` un campo de tipo `file` |
| `flow_not_declared`, `flow_not_linked`, `flow_uses_ai`, `flow_failed` | Mira [Flujos](#flujos) |
| `input_invalid`, `idempotency_key_invalid` | Corrige lo que le mandas al flujo. `param` dice cuál |
| `file_too_large`, `file_type_not_allowed`, `files_quota_exceeded` | Dile a la persona qué archivo sí sirve, o que no queda espacio |
| `quota_exceeded` | La app llenó su cupo en esta cuenta: 10.000 registros o, con los registros completos, 50 MB. Dilo; reintentar no sirve |
| `payload_too_large`, `response_too_large` | Lo que mandas pasa de 64 KB, o la respuesta de 1 MB. Guarda menos, o pide un `limit` menor |
| `no_operations_declared` | La app no declara ninguna operación en `meteor.json`, y aun así llamó a `call`. Agrega la que usa en `permissions` y sube una versión nueva. Es un error de la app, no de la persona |
| `operation_unknown` | La operación no existe en el catálogo |
| `param_invalid`, `param_unknown`, `body_invalid` | Corrige lo que mandas. `param` dice cuál, cuando viene |
| `rate_limited` | Demasiadas consultas. El kit ya esperó y reintentó una vez: no insistas en un ciclo |
| `gateway_unavailable` | La puerta no está disponible. Ofrece reintentar más tarde |
| `subscription_required`, `payment_processing`, `account_suspended`, `app_read_only` | La persona no puede usar la app por ahora: falta el pago, lo tiene el banco, el proveedor la suspendió o la suscripción no está al día. Meteor ya se lo explica. No le pidas pagar ni ofrezcas reintentar |
| Cualquier otro | Muestra «algo salió mal» con un botón para reintentar |

**`ready` se cumple o falla una sola vez.** Si falló, `call` falla siempre con el mismo error y un botón de reintentar no sirve: pide cerrar la app y abrirla de nuevo desde Meteor. El botón sirve cuando `ready` se cumplió y lo que falló fue una `call`.

Muestra un mensaje propio y corto. El `request_id` sirve para pedir ayuda.

## Los topes

| Qué | Tope |
|---|---|
| Llamadas por minuto, por cada persona con la app abierta | 120, y de esas, 30 que escriban |
| Filas por página | 100; en `items.list`, 50 |
| Lo que manda una escritura | 64 KB; `records.batch`, 256 KB y 25 operaciones |
| Lo que recorren `records.query` e `items.query` | 5.000 registros por llamada; se sigue con el cursor |
| `records.aggregate` | 100.000 registros por llamada y 30 llamadas por minuto por persona, 120 entre todas |
| Lo que devuelve una llamada | 1 MB |
| Registros propios | 10.000 por app y cuenta. Con los registros completos, además 50 MB. Puede cambiar con el plan: `usage.get` lo dice, si está habilitada |
| Rango de `bookings.list` | 31 días entre `from` y `to` |

## Moneda, país y hora

El kit informa solo el tema y el idioma. No dice la moneda, el país, la zona horaria ni el nombre de la cuenta.

- **Moneda:** deja que la persona la elija y guárdala como un registro de ajustes. No la deduzcas del idioma ni del teléfono de los contactos.
- **Hora:** las fechas llegan en UTC. Se muestran en la zona del aparato, que es la que usa el navegador si no dices otra. Puede no ser la de la cuenta: si la app corta por día o por semana, dilo en la pantalla.

## Probar sin Meteor

El kit de verdad solo responde dentro de Meteor. La plantilla trae uno de prueba que imita permisos, topes, tipos y errores, y el mismo marco, con sus bloqueos:

- `npm run probar`: construye, revisa y abre la app en nueve situaciones, y en una más si tiene algo para clientes. Dice qué falla y cómo se arregla, y deja una foto de cada una en `meteor/fotos/`.
- `npm run ver`: lo mismo, para usarla tú en el navegador.
- `npm run dev`: para escribir la pantalla con recarga al instante. Aquí **no** está el marco: un `<form>` con `action` manda, y dentro de Meteor no.

**Una app sin construir:** copia `plantilla/herramientas/` y `plantilla/package.json` a tu proyecto, pon tu carpeta con el nombre `dist/` y corre `node herramientas/probar.mjs`. Carga tu código con `<script type="module" src="./app.js">`: así un error trae su archivo y su línea.

Lo definitivo es la cuenta de prueba.

## Lo que el kit hace solo

- Pide el acceso a Meteor y lo renueva cuando vence.
- Reintenta una vez cuando la puerta pide esperar o no está disponible.
- Pide la confirmación de Meteor antes de aprobar o rechazar.
- Repite una vez una escritura cuya respuesta se perdió.
- Le avisa a Meteor cuando la puerta no responde, cuando rechaza un pedido mal hecho (400) o cuando un error de tu código queda sin atrapar. Va solo el tipo de fallo, nunca el mensaje. La persona ve un aviso, y quien administra la app ve la fecha y la versión en Empresa → Apps en revisión. Los de la cuenta de prueba los lees con `met_app_list_failures`; ahí, donde está habilitado, viene también el mensaje, la línea y las últimas consultas que fallaron. Atrapa los errores que la app sí sabe explicar.

No escribas reintentos encima de estos.

## Lo que no hay

- No hay otra red: el navegador bloquea cualquier llamada que no sea a la puerta.
- La app tampoco puede leer sus propios archivos con `fetch`: un `fetch('./datos.json')` falla aunque el archivo vaya en el paquete. Pon esos datos en un módulo de JavaScript e impórtalo. Las imágenes, fuentes, estilos y videos del paquete cargan normal desde el HTML o el CSS.
- No hay almacenamiento del navegador.
- No hay operación para filtrar o contar contactos por fecha. Sumar, contar y filtrar registros propios pide [declararlos](#datos-declarados). Editar, borrar y buscar un registro se habilita por cuenta: [Registros completos](#registros-completos).
- No hay navegación a otra página ni recarga: las dos cortan la conexión con Meteor.
