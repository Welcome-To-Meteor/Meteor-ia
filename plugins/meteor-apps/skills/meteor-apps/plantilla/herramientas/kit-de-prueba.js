/**
 * El kit de Meteor, de mentira: la misma forma que `window.meteor`, con datos en memoria.
 *
 * Imita lo que en Meteor te frena: permisos, topes, tipos de `data`, claves repetidas, versiones y
 * errores con `code`, `param` y `hint`. Lo usan `npm run dev`, `npm run probar` y tus pruebas:
 *
 *   import { crearKit } from '../herramientas/kit-de-prueba.js';
 *   globalThis.window = { meteor: crearKit({ manifiesto, datos }).meteor };
 *
 * No es la plataforma: lo definitivo es abrir la app en la cuenta donde construyes.
 */
const TOPES = { llamadas: 120, escrituras: 30, cuerpo: 65536, pagina: 100, registros: 10000, condiciones: 5, lote: 25, cuerpoDelLote: 262144, grupos: 100, medidas: 5, sumas: 30 };
const ESCRITURAS = new Set(['records.create', 'records.insert', 'records.update', 'records.delete', 'records.batch', 'records.restore', 'items.create', 'items.update']);
/** Lo que recibe cada una. Otro nombre es `param_unknown`, como en Meteor. */
export const RECIBE = {
  'contacts.list': 'limit starting_after tag', 'bookings.list': 'from to limit starting_after status resource_id',
  'records.list': 'limit starting_after', 'records.create': 'data', 'records.find': 'type key limit starting_after',
  'records.insert': 'type key data for_contact', 'records.update': 'id version data', 'records.delete': 'id version forever', 'records.batch': 'operations', 'records.restore': 'id',
  'records.query': 'type where order limit starting_after for_contact', 'records.aggregate': 'type measures where group_by',
  'items.list': 'collection limit starting_after status', 'items.query': 'collection where order limit starting_after status',
  'schema.get': '', 'usage.get': '', 'me.get': '',
};
const FECHA = /^([1-9]\d{3})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,9})?)?(Z|[+-](0\d|1[0-4]):[0-5]\d))?$/;
/** Lo que recibe un documento. */
const DEL_DOCUMENTO = ['language', 'number', 'date', 'to', 'fields', 'table', 'totals', 'text', 'signature'];
/** Las acciones que solo leen y no gastan: no llevan llave. */
const ACCIONES_QUE_LEEN = new Set(['bookings.slots', 'approvals.get', 'connections.read', 'payments.status']);
/** Lo que responde cada acción de Meteor, si los datos de prueba no dicen otra cosa. */
const EJEMPLO_DE_ACCION = {
  'team.notify': () => ({ accepted: true }),
  'whatsapp.notify': () => ({ message_id: 1 }),
  'contacts.set_stage': (i) => ({ contact_id: i.contact_id }),
  'bookings.slots': (i) => ({ event_type_id: i.event_type_id ?? 1, duration_min: 30, timezone: 'America/Bogota', slots: [15, 16, 20].map((h) => ({ starts_at: `${i.from}T${h}:00:00.000Z`, ends_at: `${i.from}T${h}:30:00.000Z` })) }),
  'bookings.create': () => ({ booking_id: 1 }),
  'contacts.find_or_create': () => ({ contact_id: 31, created: true }),
  'approvals.request': () => ({ request_id: '00000000-0000-4000-8000-000000000001' }),
  'ai.summarize': () => ({ summary: 'Resumen de ejemplo.' }),
  'ai.classify': (_i, a) => ({ answer: a.answers?.[0] ?? null }),
  'ai.ask_met': () => ({ answer: 'Respuesta de ejemplo.' }),
  'items.create': () => ({ item_id: 812, updated_at: '2027-01-20T15:00:00.000Z' }),
  'items.update': (i) => ({ item_id: i.item_id, updated_at: '2027-01-20T15:05:00.000Z' }),
  'approvals.get': () => ({ status: 'pending', decided_at: null, expires_at: '2027-12-31T15:00:00.000Z' }),
  'payments.link': () => ({ payment_id: '00000000-0000-4000-8000-000000000002' }),
  'payments.status': () => ({ status: 'awaiting_approval', url: null, amount: 150000, currency: 'COP', needs_transaction_id: false }),
  // Una fila con cada campo en `null`, que es lo que llega cuando el otro sistema no lo trae. Pon las tuyas en `actions` de los datos de prueba.
  'connections.read': (_i, a) => ({ items: [Object.fromEntries((a.connection?.fields ?? []).map((f) => [f, null]))], next_cursor: null }),
};

/** `date`, `datetime` o `null`. El 30 de febrero no es una fecha. */
function esFecha(v) {
  const m = typeof v === 'string' ? FECHA.exec(v) : null;
  if (!m || Number(m[3]) > new Date(Date.UTC(Number(m[1]), Number(m[2]), 0)).getUTCDate()) return null;
  return m[4] ? 'datetime' : 'date';
}

export function crearKit({ manifiesto, datos = {}, escenario = 'con-datos', tema = 'light', pantalla = null, ahora = Date.now, alLlamar = () => {} } = {}) {
  const permisos = new Set((manifiesto?.permissions ?? []).map((p) => p.operation));
  const tipos = manifiesto?.data?.types ?? null;
  const flujos = new Map((manifiesto?.flows ?? []).map((f) => [f.name, f]));
  const acciones = new Map((manifiesto?.actions ?? []).map((a) => [a.name, a]));
  const registros = [];
  /** Lo borrado: su copia, o `null` si se fue para siempre. */
  const borrados = new Map();
  const items = [];
  const corridas = new Map();
  const hechas = new Map();
  /** Por llave: qué se pidió y qué se respondió. */
  const porLlave = new Map();
  const archivos = new Map();
  /** Las referencias que traen los datos de ejemplo. */
  const DE_EJEMPLO = /^archivo-de-ejemplo-\d+$/;
  const llamadas = [];
  const yo = '00000000-0000-4000-8000-000000000001';
  let siguiente = 1;
  const sumas = [];

  const falla = (status, code, message, param = null, hint = null) =>
    Object.assign(new Error(hint ? `${message} ${hint}` : message), { name: 'MeteorError', status, code, param, hint, request_id: 'prueba' });
  const mal = (param, message, hint) => falla(400, 'param_invalid', message, param, hint);
  const cuando = () => new Date(ahora()).toISOString();
  const copia = (v) => JSON.parse(JSON.stringify(v));

  function guardar(type, data, key = null, creado = cuando()) {
    const r = { id: siguiente++, type, key, version: 1, data: copia(data), created_by: yo, created_at: creado, updated_at: creado };
    registros.push(r);
    return r;
  }
  if (escenario !== 'vacia') {
    // Más de una página de 100, tenga los que tenga el ejemplo.
    const total = Object.values(datos.records ?? {}).reduce((n, filas) => n + filas.length, 0);
    const veces = escenario === 'muchos' ? Math.max(12, Math.ceil(120 / Math.max(1, total))) : 1;
    for (let v = 0; v < veces; v += 1) {
      for (const [type, filas] of Object.entries(datos.records ?? {})) {
        for (const f of filas) {
          const r = guardar(type || null, f.data ?? f, f.key ? `${f.key}${v ? `-${v}` : ''}` : null, f.created_at ?? new Date(ahora() - siguiente * 3600e3).toISOString()); // sin tipo: los de `records.create`
          if (f.for_contact != null) r.para = f.for_contact;
        }
      }
    }
    for (const [code, filas] of Object.entries(datos.items ?? {})) {
      filas.forEach((data, i) => items.push({ id: items.length + 1, collection: code, status: 'draft', version: 1, data: copia(data), created_at: cuando(), updated_at: new Date(ahora() - i * 60e3).toISOString() }));
    }
  }

  // ── data: lo que la base revisa al escribir ──
  /** Por qué no vale: el mismo `code` que da la base. */
  function motivo(c, v) {
    if (c.type === 'file' && typeof v === 'string' && v.length >= 1 && v.length <= 200) return 'file_not_found';
    if (['text', 'file'].includes(c.type) && typeof v === 'string') return 'too_long';
    if (c.type === 'number' && typeof v === 'number') return 'out_of_range';
    if (c.type === 'select' && typeof v === 'string') return 'not_an_option';
    return c.type === 'ref' && Number.isInteger(v) ? 'ref_not_found' : 'type';
  }
  /** `expected` de cada problema, como lo da la base. */
  function seEsperaba(c, v) {
    const code = motivo(c, v);
    if (code === 'too_long') return c.type === 'file' ? 200 : (c.max ?? 200);
    if (code === 'out_of_range') return { ...(c.min === undefined ? {} : { min: c.min }), ...(c.max === undefined ? {} : { max: c.max }) };
    return code === 'not_an_option' ? c.options : code === 'ref_not_found' ? c.to : c.type;
  }
  function esperado(campo, v) {
    if (campo.type === 'text') return typeof v === 'string' && v.length <= (campo.max ?? (campo.index ? 200 : 65536)) ? null : `texto de hasta ${campo.max ?? (campo.index ? 200 : 65536)} caracteres`;
    if (campo.type === 'number') return typeof v === 'number' && Number.isFinite(v) && v >= (campo.min ?? -Infinity) && v <= (campo.max ?? Infinity) ? null : `número${campo.min !== undefined ? ` desde ${campo.min}` : ''}${campo.max !== undefined ? ` hasta ${campo.max}` : ''}`;
    if (campo.type === 'boolean') return typeof v === 'boolean' ? null : 'true o false';
    if (campo.type === 'date') return esFecha(v) === 'date' ? null : 'fecha AAAA-MM-DD';
    if (campo.type === 'datetime') return esFecha(v) === 'datetime' ? null : 'fecha y hora con zona, 2027-01-20T15:00:00Z';
    if (campo.type === 'select') return campo.options.includes(v) ? null : `una de: ${campo.options.join(', ')}`;
    if (campo.type === 'ref') return registros.some((r) => r.id === v && r.type === campo.to) ? null : `id de un registro «${campo.to}» que exista`;
    if (campo.type === 'file') return typeof v === 'string' && (archivos.has(v) || DE_EJEMPLO.test(v)) ? null : 'el `ref` que devolvió meteor.files.pick, de un archivo que siga guardado';
    return null;
  }
  /** `antes`: lo que tenía, si es un cambio. Ahí la clave no se vuelve a pedir, y una referencia que no cambió no se vuelve a buscar. */
  function revisarRegistro(type, data, key, antes = null) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw falla(400, 'body_invalid', '`data` tiene que ser un objeto.', 'data');
    if (JSON.stringify(data).length > TOPES.cuerpo) throw falla(413, 'payload_too_large', 'El registro pasa de 64 KB.', 'data', 'Guarda menos en cada registro.');
    if (!tipos || type === null) return; // `records.create` no sabe de tipos
    const t = Object.hasOwn(tipos, type) ? tipos[type] : null;
    if (!t) throw falla(400, 'type_unknown', `El tipo «${type}» no está declarado.`, 'type', `Declara el tipo en \`data.types\` de meteor.json, o usa uno de: ${Object.keys(tipos).join(', ')}.`);
    const problemas = [];
    const problema = (field, code, expected, hint) => problemas.push({ field, code, expected, hint });
    if (t.key?.required && !key && !antes) problema(null, 'key_required', t.key.hint ?? null, `Falta key: este tipo la pide${t.key.hint ? `, con la forma ${t.key.hint}` : ''}.`);
    for (const n of Object.keys(data)) if (!Object.hasOwn(t.fields, n)) problema(n, 'unknown_field', null, `«${n}» no está en \`data\` de meteor.json. Los que tiene: ${Object.keys(t.fields).join(', ')}.`);
    for (const [n, c] of Object.entries(t.fields)) {
      const falta = data[n] === undefined || data[n] === null;
      if (falta && c.required) problema(n, 'required', c.type, `Falta «${n}», que es obligatorio.`);
      else if (!falta && !(['ref', 'file'].includes(c.type) && antes?.[n] === data[n]) && esperado(c, data[n])) problema(n, motivo(c, data[n]), seEsperaba(c, data[n]), `«${n}» tiene que ser ${esperado(c, data[n])}.`);
    }
    if (problemas.length > 0) {
      const p = problemas.slice(0, 5);
      throw Object.assign(falla(400, 'record_invalid', 'No se guardó:', 'data', p.map((x) => x.hint).join(' ')), { problems: p });
    }
  }

  // ── leer: páginas, filtros y orden ──
  /** El cursor es de una sola consulta: con otro `where` u otro `order`, sus posiciones no significan nada. */
  function marcaDe({ limit, starting_after, ...consulta }) {
    let n = 5381;
    for (const c of JSON.stringify(Object.entries(consulta).sort())) n = (n * 33 + c.codePointAt(0)) % 2147483647;
    return n.toString(36);
  }
  function pagina(filas, input, maximo = TOPES.pagina) {
    const cursor = (f) => `cursor-${marcaDe(input)}-${f.id}`;
    const limit = input.limit ?? 20;
    if (!Number.isInteger(limit) || limit < 1 || limit > maximo) throw mal('limit', `\`limit\` va de 1 a ${maximo}.`, `Pide de a ${maximo} y sigue con \`next_cursor\`.`);
    let desde = 0;
    if (input.starting_after != null) {
      const i = filas.findIndex((f) => cursor(f) === input.starting_after);
      if (i < 0) throw mal('starting_after', 'Ese cursor no es de esta consulta.', 'Pasa el `next_cursor` de la página anterior, tal cual, y con los mismos filtros. Un `id` no sirve.');
      desde = i + 1;
    }
    const data = copia(filas.slice(desde, desde + limit));
    return desde + limit < filas.length ? { data, has_more: true, next_cursor: cursor(data.at(-1)) } : { data, has_more: false };
  }
  function lista(texto, nombre) {
    if (texto == null) return null;
    try {
      const v = JSON.parse(texto);
      if (Array.isArray(v)) return v;
    } catch { /* cae al error de abajo */ }
    throw mal(nombre, `\`${nombre}\` es un texto con una lista en JSON.`, `Pásalo con JSON.stringify([...]).`);
  }
  function conIndice(campos, campo, nombre) {
    if (!Object.hasOwn(campos, campo)) throw mal(nombre, `El campo «${campo}» no está en ese tipo.`, `Los que tiene: ${Object.keys(campos).join(', ')}.`);
    if (['json', 'file'].includes(campos[campo].type)) throw falla(400, 'field_not_indexed', `«${campo}» es de tipo ${campos[campo].type}: por él no se puede filtrar, ordenar ni sumar.`, nombre);
    if (!campos[campo].index) throw falla(400, 'field_not_indexed', `«${campo}» no lleva índice: por él no se puede filtrar, ordenar ni sumar.`, nombre, `Agrega "index": true a «${campo}» en \`data\` de meteor.json y sube una versión.`);
    return campos[campo];
  }
  /** Una fecha se compara por el instante, no por el texto: puede venir con otra zona. */
  const comparable = (campo, v) => (campo && ['date', 'datetime'].includes(campo.type) ? Date.parse(v) : v);
  const RANGOS = ['eq', 'in', 'gt', 'gte', 'lt', 'lte'];
  const ADMITE = { text: [...RANGOS, 'starts_with'], number: RANGOS, date: RANGOS, datetime: RANGOS, select: ['eq', 'in'], ref: ['eq', 'in'], boolean: ['eq'] };
  const COMPARAR = {
    eq: (a, b) => a === b, in: (a, b) => Array.isArray(b) && b.includes(a), gt: (a, b) => a > b, gte: (a, b) => a >= b,
    lt: (a, b) => a < b, lte: (a, b) => a <= b, starts_with: (a, b) => typeof a === 'string' && a.startsWith(String(b)),
  };
  function condiciones(input, campoDe) {
    const where = lista(input.where, 'where') ?? [];
    if (where.length > TOPES.condiciones) throw mal('where', `Hasta ${TOPES.condiciones} condiciones.`);
    return where.map((c) => {
      if (!Array.isArray(c) || c.length !== 3 || !Object.hasOwn(COMPARAR, c[1])) throw mal('where', 'Cada condición es ["campo", "comparador", valor].', `Comparadores: ${Object.keys(COMPARAR).join(', ')}.`);
      const [nombre, op, valor] = c;
      if (op === 'in' && (!Array.isArray(valor) || valor.length < 1 || valor.length > 20)) throw mal('where', '`in` lleva una lista de 1 a 20 valores.');
      const campo = campoDe(nombre);
      if (!ADMITE[campo.type].includes(op)) throw mal('where', `«${nombre}» es de tipo ${campo.type}: admite ${ADMITE[campo.type].join(', ')}.`);
      const suelto = { ...campo, min: undefined, max: undefined, index: true };
      for (const v of op === 'in' ? valor : [valor]) {
        const no = campo.type === 'ref' ? (Number.isSafeInteger(v) && v > 0 ? null : 'el id de un registro, como número entero') : esperado(suelto, v);
        if (no) throw mal('where', `«${nombre}» se compara con ${no}.`);
      }
      return (f) => f.data[nombre] != null && COMPARAR[op](comparable(campo, f.data[nombre]), op === 'in' ? valor.map((v) => comparable(campo, v)) : comparable(campo, valor));
    });
  }
  const filtrar = (filas, input, campoDe) => {
    const cumple = condiciones(input, campoDe);
    return filas.filter((f) => cumple.every((c) => c(f)));
  };
  const porId = (filas) => [...filas].sort((a, b) => b.id - a.id);
  function ordenar(filas, input, campos) {
    const order = lista(input.order, 'order');
    if (!order) return porId(filas);
    const [campo, sentido = 'asc'] = order;
    if (typeof campo !== 'string' || order.length > 2 || !['asc', 'desc'].includes(sentido)) throw mal('order', '`order` es ["campo", "asc" o "desc"].');
    const c = conIndice(campos, campo, 'order');
    const s = sentido === 'asc' ? 1 : -1;
    const v = (f) => comparable(c, f.data[campo]);
    // Con `order` salen solo los que tienen ese campo, como en Meteor.
    return filas.filter((f) => f.data[campo] != null).sort((a, b) => (v(a) === v(b) ? a.id - b.id : v(a) > v(b) ? 1 : -1) * s);
  }
  /** Los campos de un tipo declarado. Sin `data` no hay por qué filtrar: se busca con records.find. */
  function camposDe(type) {
    if (typeof type !== 'string' || !type) throw mal('type', 'Falta `type`.');
    if (!tipos) throw falla(400, 'type_unknown', 'Esta app no declara `data` en meteor.json, así que no se puede consultar por campos.', 'type', 'Declara el tipo, o usa records.find.');
    if (!Object.hasOwn(tipos, type)) throw falla(400, 'type_unknown', `El tipo «${type}» no está declarado.`, 'type', `Usa uno de: ${Object.keys(tipos).join(', ')}.`);
    return tipos[type].fields;
  }
  /** Medidas y grupos de records.aggregate, con lo que admite cada una. */
  const MEDIDAS = { count: [], sum: ['number'], avg: ['number'], min: ['number', 'date', 'datetime'], max: ['number', 'date', 'datetime'] };
  function medir(filas, op, campo, c) {
    if (op === 'count') return filas.length;
    const v = filas.map((f) => f.data[campo]).filter((x) => x != null).map((x) => comparable(c, x));
    if (v.length === 0) return null;
    if (op === 'sum' || op === 'avg') return v.reduce((a, b) => a + b, 0) / (op === 'avg' ? v.length : 1);
    const uno = v.reduce((a, b) => ((op === 'min' ? a < b : a > b) ? a : b));
    return c.type === 'number' ? uno : new Date(uno).toISOString().replace('Z', '000Z');
  }
  const deTipo = (type) => {
    if (typeof type !== 'string' || !type) throw mal('type', 'Falta `type`.');
    return registros.filter((r) => r.type === type);
  };
  /** `for_contact`: de qué contacto es un registro, en un tipo de clientes. Lo manda y lo ve solo el equipo, con contacts.list. */
  const sinDuena = ({ para, ...r }) => r;
  const deClientes = (type) => tipos?.[type]?.access === 'customer';
  function revisarContacto(type, para, codigo) {
    if (!Number.isSafeInteger(para) || para < 1) throw falla(400, codigo, '`for_contact` es el id de un contacto, como número entero.', 'for_contact');
    if (!permisos.has('contacts.list')) throw falla(403, 'operation_not_granted', 'Para usar `for_contact`, la app también necesita contacts.list.', 'for_contact', 'Agrégala en `permissions` de meteor.json, con su motivo.');
    if (!deClientes(type)) throw falla(400, codigo, '`for_contact` solo va en un tipo con "access": "customer".', 'for_contact');
  }
  function buscado(id, version) {
    const r = registros.find((x) => x.id === id);
    if (!r) throw falla(404, 'not_found', 'Ese registro no existe.', 'id');
    if (r.version !== version) throw falla(409, 'version_conflict', 'El registro cambió desde que lo leíste.', 'version', 'Vuelve a leerlo y decide otra vez.');
    return r;
  }

  const OPERACIONES = {
    'records.create': ({ data }) => {
      revisarRegistro(null, data);
      const r = guardar(null, data);
      return { data: { id: r.id, created_at: r.created_at } };
    },
    'records.list': (i) => pagina([...registros].sort((a, b) => b.id - a.id).map(({ id, data, created_at }) => ({ id, data, created_at })), i),
    'records.find': (i) => pagina(deTipo(i.type).filter((r) => i.key == null || r.key === i.key).sort((a, b) => b.id - a.id).map(sinDuena), i),
    'records.insert': ({ type, key = null, data, for_contact: para = null }) => {
      if (typeof type !== 'string' || !/^[a-z][a-z0-9_-]{0,39}$/.test(type)) throw falla(400, 'body_invalid', '`type` va en minúsculas, sin espacios.', 'type');
      revisarRegistro(type, data, key);
      if (para !== null) {
        revisarContacto(type, para, 'body_invalid');
        if (!(datos.contacts ?? []).some((c) => c.id === para)) throw falla(404, 'not_found', 'Ese contacto no existe en esta cuenta o ya no está activo.', 'for_contact');
      }
      // En un tipo de clientes cada quien tiene sus claves, salvo con `key.shared`.
      const chocan = (r) => !deClientes(type) || tipos[type].key?.shared === true || (r.para ?? null) === para;
      if (key !== null && registros.some((r) => r.type === type && r.key === key && chocan(r))) throw falla(409, 'key_taken', 'Esa clave ya está tomada.', 'key');
      if (registros.length >= TOPES.registros) throw falla(429, 'quota_exceeded', 'La app llenó su cupo de registros.');
      const r = guardar(type, data, key);
      if (para !== null) r.para = para;
      return { data: { id: r.id, version: 1, created_at: r.created_at } };
    },
    'records.update': ({ id, version, data }) => {
      const r = buscado(id, version);
      revisarRegistro(r.type, data, r.key, r.data);
      Object.assign(r, { data: copia(data), version: r.version + 1, updated_at: cuando() });
      return { data: { id, version: r.version, updated_at: r.updated_at } };
    },
    'records.delete': ({ id, version, forever = false }) => {
      if (typeof forever !== 'boolean') throw falla(400, 'body_invalid', '`forever` es true o false.', 'forever');
      const r = registros.find((x) => x.id === id);
      if (!r && forever && borrados.has(id)) borrados.set(id, null);
      else {
        registros.splice(registros.indexOf(buscado(id, version)), 1);
        // Sin el permiso de recuperar no queda copia, como en Meteor.
        borrados.set(id, permisos.has('records.restore') && !forever ? r : null);
      }
      return { data: { id, deleted_at: cuando() } };
    },
    'records.restore': ({ id }) => {
      const vivo = registros.find((x) => x.id === id);
      if (vivo) return { data: { id, version: vivo.version, updated_at: vivo.updated_at } };
      const r = borrados.get(id);
      if (!r) throw falla(404, 'not_found', 'Ese registro no existe o ya no se puede recuperar.', 'id');
      const chocan = (x) => !deClientes(r.type) || tipos[r.type].key?.shared === true || (x.para ?? null) === (r.para ?? null);
      if (r.key !== null && registros.some((x) => x.type === r.type && x.key === r.key && chocan(x))) throw falla(409, 'key_taken', 'Esa clave ya está tomada.', 'key');
      registros.push({ ...r, version: r.version + 1, updated_at: cuando() });
      borrados.delete(id);
      return { data: { id, version: r.version + 1, updated_at: cuando() } };
    },
    'records.query': (i) => {
      const campos = camposDe(i.type);
      if (i.for_contact != null) revisarContacto(i.type, i.for_contact, 'param_invalid');
      const suyos = deTipo(i.type).filter((r) => i.for_contact == null || r.para === i.for_contact);
      const conDuena = deClientes(i.type) && permisos.has('contacts.list');
      return pagina(ordenar(filtrar(suyos, i, (n) => conIndice(campos, n, 'where')), i, campos).map((r) => (conDuena ? { ...sinDuena(r), for_contact: r.para ?? null } : sinDuena(r))), i);
    },
    'records.aggregate': (i) => {
      const campos = camposDe(i.type);
      const medidas = lista(i.measures, 'measures');
      if (!medidas || medidas.length < 1 || medidas.length > TOPES.medidas) throw mal('measures', `\`measures\` lleva de 1 a ${TOPES.medidas} medidas.`, 'Ejemplo: JSON.stringify([["count"], ["sum", "precio"]]).');
      const pedidas = medidas.map((m) => {
        const [op, campo] = Array.isArray(m) ? m : [];
        if (!Object.hasOwn(MEDIDAS, op ?? '') || m.length !== (op === 'count' ? 1 : 2)) throw mal('measures', 'Cada medida es ["count"] o ["sum", "avg", "min" o "max", "campo"].');
        if (op === 'count') return { op, nombre: op };
        const c = conIndice(campos, campo, 'measures');
        if (!MEDIDAS[op].includes(c.type)) throw mal('measures', `\`${op}\` no aplica a «${campo}», que es de tipo ${c.type}: va con campos ${MEDIDAS[op].join(', ')}.`);
        return { op, campo, c, nombre: `${op}_${campo}` };
      });
      if (new Set(pedidas.map((p) => p.nombre)).size !== pedidas.length) throw mal('measures', 'Una medida está repetida en measures.');
      if (i.group_by != null && !['text', 'select', 'boolean', 'ref'].includes(conIndice(campos, i.group_by, 'group_by').type)) throw mal('group_by', '`group_by` es un campo con índice de tipo text, select, boolean o ref.');
      const filas = filtrar(deTipo(i.type), i, (n) => conIndice(campos, n, 'where'));
      const hace = ahora() - 60e3;
      if (sumas.filter((t) => t > hace).length >= TOPES.sumas) throw falla(429, 'rate_limited', `records.aggregate admite ${TOPES.sumas} por minuto por persona.`, null, 'Pide varias medidas en una sola llamada, y no sumes en un ciclo.');
      sumas.push(ahora());
      const grupos = new Map(i.group_by == null ? [[null, []]] : []);
      for (const f of filas) {
        const g = i.group_by == null || f.data[i.group_by] == null ? null : String(f.data[i.group_by]);
        grupos.set(g, [...(grupos.get(g) ?? []), f]);
      }
      const data = [...grupos].map(([group, suyas]) => ({ group, values: Object.fromEntries(pedidas.map((p) => [p.nombre, medir(suyas, p.op, p.campo, p.c)])) }));
      // Los de mayor primera medida van primero; lo que no tiene valor, al final.
      const primera = (x) => x.values[pedidas[0].nombre];
      data.sort((a, b) => (primera(a) === primera(b) ? (String(a.group) < String(b.group) ? -1 : 1) : primera(a) === null ? 1 : primera(b) === null ? -1 : primera(a) > primera(b) ? -1 : 1));
      return { data: data.slice(0, TOPES.grupos), has_more: data.length > TOPES.grupos };
    },
    'records.batch': ({ operations }) => {
      if (!Array.isArray(operations) || operations.length < 1 || operations.length > TOPES.lote) throw falla(400, 'body_invalid', `Un lote lleva de 1 a ${TOPES.lote} operaciones.`, 'operations');
      if (JSON.stringify(operations).length > TOPES.cuerpoDelLote) throw falla(413, 'payload_too_large', 'El lote pasa de 256 KB.', 'operations');
      const antes = copia(registros);
      const id = siguiente;
      const tocados = new Set();
      let n = 0;
      try {
        const data = [];
        for (const [i, o] of operations.entries()) {
          n = i;
          const { op, ...resto } = o ?? {};
          if (!['insert', 'update', 'delete'].includes(op)) throw falla(400, 'body_invalid', '`op` es insert, update o delete.', 'op');
          revisarNombres(`records.${op}`, resto);
          if (op !== 'insert' && tocados.has(resto.id)) throw falla(400, 'body_invalid', 'Ese registro ya va en otra operación del mismo lote.', 'id', 'Junta los dos cambios en uno.');
          tocados.add(resto.id);
          if (!permisos.has(`records.${op}`)) throw falla(403, 'operation_not_granted', `La app no pidió «records.${op}», y el lote la usa.`, null, 'Agrégala en `permissions` de meteor.json, con su motivo.');
          const { id: hecho, version = null } = OPERACIONES[`records.${op}`](resto).data;
          data.push({ op, id: hecho, version, created_by: op === 'delete' ? null : yo });
        }
        return { data };
      } catch (e) {
        registros.splice(0, registros.length, ...antes); // todos o ninguno
        siguiente = id;
        throw Object.assign(e, { param: ['op', 'id', 'type', 'data', 'version', 'key', 'for_contact'].includes(e.param) && !['key_taken', 'version_conflict', 'not_found'].includes(e.code) ? `operations/${n}/${e.param}` : `operations/${n}` });
      }
    },
    'items.list': (i) => pagina(deColeccion(i.collection).filter((x) => !i.status || x.status === i.status).sort((a, b) => b.id - a.id), i, 50),
    'items.query': (i) => {
      const filas = deColeccion(i.collection).filter((x) => !i.status || x.status === i.status);
      const order = lista(i.order, 'order') ?? ['id', 'desc'];
      if (order[0] !== 'id' || order.length > 2 || ![undefined, 'asc', 'desc'].includes(order[1])) throw mal('order', 'items.query solo ordena por id: ["id","desc"] o ["id","asc"].', 'Para otro orden, trae las páginas y ordénalas en la app.');
      const cumplen = porId(filtrar(filas, i, (n) => campoDeColeccion(i.collection, n)));
      return pagina(order[1] === 'desc' ? cumplen : cumplen.reverse(), i);
    },
    'contacts.list': (i) => pagina((escenario === 'vacia' ? [] : (datos.contacts ?? [])).filter((c) => !i.tag || (c.tags ?? []).includes(i.tag)).sort((a, b) => b.id - a.id), i),
    'bookings.list': (i) => {
      const [de, a] = [Date.parse(i.from), Date.parse(i.to)];
      if (!(a > de) || a - de > 31 * 864e5) throw mal('to', 'El rango es de 31 días como máximo.');
      return pagina((escenario === 'vacia' ? [] : (datos.bookings ?? [])).filter((b) => Date.parse(b.starts_at) >= de && Date.parse(b.starts_at) < a), i);
    },
    // Las colecciones, solo si la app puede leer alguna.
    'schema.get': () => ({
      data: {
        types: Object.fromEntries(Object.entries(copia(tipos ?? {})).map(([n, t]) => [n, { access: 'team', ...t }])),
        collections: ['items.list', 'items.query'].some((o) => permisos.has(o))
          ? Object.keys(datos.items ?? {}).sort().map((code) => {
            const { name = code, fields = {} } = datos.collections?.[code] ?? {};
            return { code, name, fields: Object.entries(fields).map(([key, c]) => ({ key, label: key, type: c.type, required: !!c.required, ...(c.options ? { options: c.options } : {}) })) };
          })
          : [],
      },
    }),
    'usage.get': () => {
      const hechas = sumas.filter((t) => t > ahora() - 60e3).length;
      return {
        data: {
          records: { used: registros.length, limit: TOPES.registros }, bytes: { used: JSON.stringify(registros).length, limit: 52428800 },
          runs_today: { used: corridas.size, limit: 500 }, files_bytes: { used: [...archivos.values()].reduce((s, a) => s + a.size, 0), limit: 209715200 },
          aggregates_per_minute: { used: hechas, limit: TOPES.sumas, app_used: hechas, app_limit: 120 },
        },
      };
    },
    'me.get': () => ({ data: { id: yo, type: 'team', operations: [...permisos] } }),
  };
  // Situación «cliente»: la app la abrió uno de tus clientes. Solo lo suyo, solo tipos `customer` y solo lo que declaran.
  const cliente = escenario === 'cliente' ? (datos.cliente ?? registros.find((r) => r.para != null)?.para ?? 1) : null;
  if (cliente !== null) {
    const negada = () => falla(403, 'operation_not_granted', 'Un cliente no puede hacer eso.');
    const suyo = (type, que) => {
      if (typeof type !== 'string' || !deClientes(type) || !tipos[type].customer?.can?.includes(que)) throw negada();
      return tipos[type].customer;
    };
    const soloLoSuyo = (data, { write = [] }) => {
      const otro = Object.keys(data ?? {}).find((k) => !write.includes(k));
      if (otro) throw falla(400, 'data_invalid', `Un cliente no escribe «${otro}».`, 'data', `Los que escribe: ${write.join(', ') || 'ninguno'}.`);
    };
    const leer = (nombre) => {
      const deTodos = OPERACIONES[nombre];
      return (i) => {
        if (i.for_contact !== undefined) throw negada();
        const { hide = [] } = suyo(i.type, 'read');
        const todos = registros.splice(0);
        registros.push(...todos.filter((r) => r.type === i.type && r.para === cliente));
        try {
          const r = deTodos(i);
          return { ...r, data: r.data.map(({ for_contact: _de, ...x }) => ({ ...x, data: Object.fromEntries(Object.entries(x.data).filter(([k]) => !hide.includes(k))) })) };
        } finally {
          registros.splice(0, registros.length, ...todos);
        }
      };
    };
    const [insertar, cambiar] = [OPERACIONES['records.insert'], OPERACIONES['records.update']];
    const DE_CLIENTE = {
      'schema.get': () => ({ data: { types: Object.fromEntries(Object.entries(copia(tipos ?? {})).filter(([, t]) => t.access === 'customer')), collections: [] } }),
      'me.get': () => ({ data: { id: '00000000-0000-4000-8000-000000000002', type: 'customer', operations: Object.keys(DE_CLIENTE).filter((o) => permisos.has(o)) } }),
      'records.query': leer('records.query'),
      'records.find': leer('records.find'),
      'records.insert': ({ type, key = null, data, for_contact: para }) => {
        if (para !== undefined) throw negada();
        soloLoSuyo(data, suyo(type, 'create'));
        const chocan = (r) => tipos[type].key?.shared === true || r.para === cliente;
        if (key !== null && registros.some((r) => r.type === type && r.key === key && chocan(r))) throw falla(409, 'key_taken', 'Esa clave ya está tomada.', 'key');
        const r = insertar({ type, data, key: key === null ? null : `${key} ` }); // sin chocar con las de los demás
        Object.assign(registros.at(-1), { para: cliente, key });
        return r;
      },
      'records.update': ({ id, version, data }) => {
        const r = registros.find((x) => x.id === id && x.para === cliente);
        if (!r) throw falla(404, 'not_found', 'Ese registro no existe.', 'id');
        const c = suyo(r.type, 'update');
        soloLoSuyo(data, c);
        return cambiar({ id, version, data: { ...Object.fromEntries(Object.entries(r.data).filter(([k]) => !(c.write ?? []).includes(k))), ...data } });
      },
    };
    for (const o of Object.keys(OPERACIONES)) OPERACIONES[o] = DE_CLIENTE[o] ?? (() => { throw negada(); });
  }
  function deColeccion(code) {
    if (!Object.hasOwn(datos.items ?? {}, code)) throw falla(404, 'not_found', 'Esa colección no existe o no te la concedieron.', 'collection', 'Usa el `code` de la colección, que sale de met_app_map.');
    return items.filter((x) => x.collection === code);
  }

  /** Con qué se compara un campo de una colección. Sus tipos salen del mapa: sin él, se deja pasar. */
  function campoDeColeccion(code, nombre) {
    const campos = datos.collections?.[code]?.fields;
    if (!campos) return { type: typeof datos.items[code].find((d) => d[nombre] != null)?.[nombre] === 'number' ? 'number' : 'text' };
    if (!Object.hasOwn(campos, nombre)) throw mal('where', `«${nombre}» no está en esa colección.`, `Los que tiene: ${Object.keys(campos).join(', ')}.`);
    const { type } = campos[nombre];
    const como = { email: 'text', url: 'text', prompt: 'text', richtext: 'text', currency: 'number' }[type] ?? type;
    if (como === 'select') return { type: 'select', options: campos[nombre].options ?? [] };
    if (!Object.hasOwn(ADMITE, como) || como === 'ref') throw mal('where', `«${nombre}» es de tipo ${type}: por él no se puede filtrar.`);
    return { type: como };
  }
  function revisarNombres(operation, input) {
    const admite = RECIBE[operation].split(' ');
    for (const k of Object.keys(input)) if (input[k] !== undefined && !admite.includes(k)) throw falla(400, 'param_unknown', `«${operation}» no recibe «${k}».`, k, RECIBE[operation] ? `Recibe: ${admite.join(', ')}.` : 'No recibe nada.');
  }

  // ── lo que pasa antes de cada llamada ──
  async function antes(nombre, escribe) {
    if (escenario === 'sin-conexion') throw falla(0, 'timeout', 'Met no respondió a tiempo. Abre esta app desde Met.');
    const hace = ahora() - 60e3;
    const recientes = llamadas.filter((l) => l.t > hace);
    llamadas.push({ nombre, escribe, t: ahora() });
    if (recientes.length >= TOPES.llamadas || (escribe && recientes.filter((l) => l.escribe).length >= TOPES.escrituras)) {
      throw falla(429, 'rate_limited', 'Demasiadas consultas en un minuto.', null, `Junta llamadas: son ${TOPES.llamadas} por minuto, y ${TOPES.escrituras} que escriban.`);
    }
    if (escenario === 'falla' && !escribe) throw falla(503, 'gateway_unavailable', 'La puerta de datos no está disponible.');
  }
  const avisar = (nombre, promesa) =>
    promesa.then(
      (r) => (alLlamar({ operation: nombre, ok: true }), r),
      (e) => {
        alLlamar({ operation: nombre, ok: false, code: e.code ?? 'error', param: e.param ?? null, hint: e.hint ?? e.message });
        throw e;
      },
    );

  async function call(operation, input = {}) {
    if (permisos.size === 0) throw falla(0, 'no_operations_declared', 'Esta app no declaró ninguna operación en meteor.json.', null, 'Agrega la que usas en `permissions`.');
    const escribe = ESCRITURAS.has(operation);
    await antes(operation, escribe);
    if (!Object.hasOwn(OPERACIONES, operation)) throw falla(404, 'operation_unknown', `«${operation}» no existe, o este kit de prueba no la trae.`, null, 'Mira met_app_search_operations.');
    if (!permisos.has(operation)) throw falla(403, 'operation_not_granted', `La app no pidió «${operation}».`, null, 'Agrégala en `permissions` de meteor.json, con su motivo.');
    if (escenario === 'sin-permiso' && escribe) throw falla(403, 'operation_not_granted', 'La persona no tiene ese permiso.');
    if (!escribe) {
      for (const [k, v] of Object.entries(input ?? {})) if (v != null && !['string', 'number', 'boolean'].includes(typeof v)) throw mal(k, 'Un parámetro de lectura es texto, número o sí/no.', 'Una lista va como texto: JSON.stringify([...]).');
    }
    revisarNombres(operation, input ?? {});
    return OPERACIONES[operation](input ?? {});
  }

  async function correr(nombre, input, opciones) {
    // Como el kit de Meteor: si no mandas llave, pone una, y el error la trae para reintentar.
    const llave = opciones?.idempotencyKey ?? `prueba-${String(porLlave.size + 1).padStart(6, '0')}`;
    try {
      return await correrCon(nombre, copia(input ?? {}), llave);
    } catch (e) {
      throw Object.assign(e, { idempotency_key: llave });
    }
  }
  function revisarEntrada(nombre, campos, input) {
    for (const k of Object.keys(input)) if (!Object.hasOwn(campos, k)) throw falla(400, 'input_invalid', `«${nombre}» no recibe «${k}».`, `input.${k}`);
    for (const [k, r] of Object.entries(campos)) {
      if (input[k] == null) {
        if (r.required) throw falla(400, 'input_invalid', `A «${nombre}» le falta «${k}».`, `input.${k}`);
        continue;
      }
      const e = esperado(r.type === 'text' ? { type: 'text', max: 4000 } : r, input[k]);
      if (e) throw falla(400, 'input_invalid', `«${k}»: se esperaba ${e}.`, `input.${k}`);
    }
  }
  /** Lo que Meteor hace por la app. Aquí no pasa nada de verdad: responde lo que pongas en `actions` de los datos de prueba, o un ejemplo. */
  async function hacer(nombre, crudo, opciones) {
    const input = copia(crudo ?? {});
    const a = acciones.get(nombre);
    if (!a) throw falla(404, 'action_not_declared', `La acción «${nombre}» no está en meteor.json.`, 'name', 'Agrégala en `actions`, con su `use`, su motivo y su entrada.');
    await antes(`actions.run ${nombre}`, !ACCIONES_QUE_LEEN.has(a.use));
    if (escenario === 'sin-permiso') throw falla(403, 'permission_required', 'La persona no tiene permiso en Meteor para hacer esto.');
    revisarEntrada(nombre, a.input ?? {}, input);
    const action_id = `accion-${hechas.size + 1}`;
    const salida = { status: 'ok', action_id, output: copia(datos.actions?.[nombre] ?? EJEMPLO_DE_ACCION[a.use]?.(input, a) ?? null) };
    if (escenario === 'sin-ia' && a.use.startsWith('ai.')) throw falla(429, 'ai_quota_exceeded', 'Esta app ya usó la inteligencia artificial que tiene para hoy. Vuelve a la medianoche de la empresa.');
    const llave = opciones?.idempotencyKey;
    // Las de inteligencia artificial la exigen aunque no cambien nada: evita cobrar dos veces un reintento.
    if (ACCIONES_QUE_LEEN.has(a.use)) return salida;
    if (llave === undefined) throw falla(400, 'idempotency_key_required', 'Esta acción necesita `idempotencyKey`.', 'idempotencyKey', 'Ármala con lo que la hace única, como `pedido-salio-123`: si dos personas tocan a la vez, se hace una sola vez.');
    if (typeof llave !== 'string' || !/^[A-Za-z0-9_-]{8,128}$/.test(llave)) throw falla(400, 'idempotency_key_invalid', '`idempotencyKey` tiene de 8 a 128 letras, números, guiones o guiones bajos.', 'idempotencyKey');
    const pedido = JSON.stringify(Object.entries(input).filter(([, v]) => v != null).sort());
    const previa = hechas.get(`${nombre} ${llave}`);
    if (previa && previa.pedido !== pedido) throw falla(409, 'idempotency_key_reused', 'Esa llave ya se usó con otro pedido.', 'idempotencyKey', 'Usa una llave nueva para un pedido distinto.');
    if (previa) return previa.salida;
    if (escenario === 'accion-dudosa') throw falla(409, 'outcome_unknown', 'No se sabe si la acción alcanzó a hacerse.', null, 'No la repitas, ni con otra llave: revisa primero en Meteor si quedó hecha.');
    hechas.set(`${nombre} ${llave}`, { pedido, salida });
    return escenario === 'flujo-lento' ? { status: 'running', action_id } : salida;
  }
  async function correrCon(nombre, input, llave) {
    const f = flujos.get(nombre);
    if (!f) throw falla(404, 'flow_not_declared', `El flujo «${nombre}» no está en meteor.json.`, 'name', 'Agrégalo en `flows`, con su motivo y su entrada.');
    await antes(`flows.run ${nombre}`, true);
    if (escenario === 'sin-permiso') throw falla(403, 'permission_required', 'La persona no puede usar esta app.');
    if (typeof llave !== 'string' || !/^[A-Za-z0-9_-]{8,128}$/.test(llave)) throw falla(400, 'idempotency_key_invalid', '`idempotencyKey` tiene de 8 a 128 letras, números, guiones o guiones bajos.', 'idempotencyKey');
    if (JSON.stringify(input).length > 32768) throw falla(400, 'input_too_large', 'La entrada pasa de 32 KB.', 'input');
    revisarEntrada(nombre, f.input ?? {}, input);
    const pedido = JSON.stringify([nombre, Object.entries(input).filter(([, v]) => v != null).sort()]);
    const previo = porLlave.get(llave);
    if (previo && previo.pedido !== pedido) throw falla(409, 'idempotency_key_reused', 'Esa llave ya se usó con otro pedido.', 'idempotencyKey', 'Usa una llave nueva para un pedido distinto.');
    if (previo) return corridas.get(previo.run_id);
    const run_id = `corrida-${corridas.size + 1}`;
    porLlave.set(llave, { pedido, run_id });
    corridas.set(run_id, { status: 'ok', run_id, output: copia(datos.flows?.[nombre] ?? null) });
    return escenario === 'flujo-lento' ? { status: 'running', run_id } : corridas.get(run_id);
  }

  const PUNTO = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  const aBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  /** Lo que la persona escogería: una foto, o un PDF o un CSV si la app no recibe imágenes. */
  const DE_PRUEBA = [
    { name: 'foto-de-prueba.png', type: 'image/png', bytes: aBytes(PUNTO) },
    { name: 'documento-de-prueba.pdf', type: 'application/pdf', bytes: new TextEncoder().encode('%PDF-1.4 prueba') },
    { name: 'tabla-de-prueba.csv', type: 'text/csv', bytes: new TextEncoder().encode('nombre;valor') },
  ];
  async function escogerArchivo(opciones) {
    if (!Object.values(tipos ?? {}).some((t) => Object.values(t.fields ?? {}).some((c) => c.type === 'file'))) throw falla(404, 'file_not_declared', 'La app no declara que recibe archivos.', null, 'Agrega en `data` un campo de tipo `file` y guarda ahí el `ref`.');
    const { accept, max } = opciones ?? {};
    const admite = (accept === undefined ? [] : [accept].flat()).map(String);
    if (admite.some((a) => a.includes(','))) throw falla(400, 'file_type_not_allowed', 'Cada tipo de `accept` va aparte.', 'accept', 'Usa una lista: `[\'image/*\', \'application/pdf\']`.');
    const a = DE_PRUEBA.find((x) => !admite.length || admite.some((t) => t === x.type || (t.endsWith('/*') && x.type.startsWith(t.slice(0, -1))) || x.name.endsWith(t.toLowerCase())));
    if (!a) throw falla(400, 'file_type_not_allowed', 'Ese tipo de archivo no se puede usar aquí.', 'accept', 'Se admiten JPG, PNG, WebP, GIF, HEIC, PDF, CSV, TXT, XLSX y DOCX.');
    if (typeof max === 'number' && max > 0 && a.bytes.length > max) throw falla(413, 'file_too_large', `El archivo pesa más de ${max} bytes.`, 'max', '`max` va en bytes: 5 MB son 5 * 1024 * 1024.');
    const ficha = { ref: `archivo-${archivos.size + 1}`, name: a.name, type: a.type, size: a.bytes.length };
    archivos.set(ficha.ref, ficha);
    return { ...ficha };
  }
  async function abrirArchivo(ref) {
    // Las referencias de los datos de ejemplo abren la foto de prueba.
    const ficha = archivos.get(ref) ?? (DE_EJEMPLO.test(String(ref)) ? { ref, name: DE_PRUEBA[0].name, type: DE_PRUEBA[0].type, size: DE_PRUEBA[0].bytes.length } : null);
    if (!ficha) throw falla(404, 'file_not_found', 'No hay un archivo con esa referencia en esta app.', 'ref');
    const { bytes } = DE_PRUEBA.find((x) => x.type === ficha.type);
    return { ...ficha, blob: new Blob([bytes], { type: ficha.type }), dataUrl: ficha.type.startsWith('image/') ? `data:${ficha.type};base64,${PUNTO}` : null };
  }

  // En Meteor la persona escoge el archivo y revisa las columnas. Aquí entra una fila de ejemplo y la segunda no cumple.
  async function traerRegistros(type) {
    if (!Object.hasOwn(tipos ?? {}, String(type))) throw falla(404, 'type_unknown', 'Esta versión de la app no declara ese tipo de registro.', 'type', 'Declara el tipo en `data` de `meteor.json`.');
    const deEjemplo = { text: 'De un archivo', number: 1, boolean: true, date: '2027-01-31', datetime: '2027-01-31T15:00:00Z', ref: 1 };
    const data = Object.fromEntries(Object.entries(tipos[type].fields).filter(([, c]) => c.type !== 'file' && c.type !== 'json' && (c.required || c.type !== 'ref'))
      .map(([n, c]) => [n, c.type === 'select' ? c.options[0] : c.type === 'number' ? Math.min(Math.max(1, c.min ?? 1), c.max ?? Infinity) : c.type === 'text' ? deEjemplo.text.slice(0, c.max ?? 200) : deEjemplo[c.type]]));
    await llamar('records.insert', { type, data, ...(tipos[type].key ? { key: `archivo-${registros.length + 1}` } : {}) });
    return { imported: 1, already: 0, failed: 1, undone: 0 };
  }
  async function sacarRegistros(type) {
    if (!Object.hasOwn(tipos ?? {}, String(type))) throw falla(404, 'type_unknown', 'Esta versión de la app no declara ese tipo de registro.', 'type', 'Declara el tipo en `data` de `meteor.json`.');
    return { downloaded: true };
  }
  /** Lo que en Meteor pide un sí de la persona. Aquí siempre lo da, y no pasa nada de verdad. */
  async function miniaturas(refs) {
    if (!Array.isArray(refs) || refs.length > 24) throw falla(0, 'param_invalid', 'Pide hasta 24 miniaturas a la vez, en una lista de ref.', 'refs');
    return Promise.all(refs.map(async (ref) => ({ ref, dataUrl: await abrirArchivo(ref).then((a) => a.dataUrl, () => null) })));
  }
  async function armarPdf(nombre, contenido) {
    const doc = (manifiesto?.documents ?? []).find((d) => d.name === nombre);
    if (!doc) throw falla(404, 'document_not_declared', `El documento «${nombre}» no está en meteor.json.`, 'name', 'Agrégalo en `documents`, con su plantilla, su título y su motivo.');
    const c = copia(contenido ?? {});
    const sobra = Object.keys(c).find((k) => !DEL_DOCUMENTO.includes(k));
    if (sobra) throw falla(400, 'document_invalid', `«${sobra}» no existe en un documento.`, sobra, `Aquí van: ${DEL_DOCUMENTO.join(', ')}.`);
    if (c.date && esFecha(c.date) !== 'date') throw falla(400, 'document_invalid', '`date` es un día, así: `2027-01-31`.', 'date');
    const ancha = (c.table?.rows ?? []).findIndex((f) => f.length !== c.table.columns.length);
    if (ancha >= 0) throw falla(400, 'document_invalid', `Cada fila lleva ${c.table.columns.length} celdas, una por columna.`, `table.rows.${ancha}`);
    if ((c.table?.rows ?? []).length > 200) throw falla(400, 'document_invalid', '`table.rows` lleva como máximo 200.', 'table.rows');
    const ficha = { ref: `archivo-${archivos.size + 1}`, name: `${[doc.title, c.number].filter(Boolean).join(' ')}.pdf`, type: 'application/pdf', size: DE_PRUEBA[1].bytes.length };
    archivos.set(ficha.ref, ficha);
    return { ...ficha };
  }
  async function descargar(ref) {
    await abrirArchivo(ref);
    return { downloaded: true };
  }
  async function abrirEnlace(url) {
    const u = /^https:\/\//.test(String(url)) && URL.canParse(String(url)) ? new URL(url) : null;
    if (!u || u.port || u.username) throw falla(400, 'link_invalid', 'Ese enlace no se puede abrir.', 'url', 'Va completo, con `https://`.');
    if (!(manifiesto?.links ?? []).some((l) => l.host === u.hostname)) throw falla(403, 'link_not_allowed', `Esta app no tiene permiso para abrir ${u.hostname}.`, 'url', 'Agrega ese sitio en `links` de `meteor.json`.');
    return { opened: true };
  }
  async function compartir(pantalla) {
    if (typeof pantalla !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9/_=&.-]{0,199}$/.test(pantalla)) throw falla(400, 'screen_invalid', 'Ese nombre de pantalla no sirve para un enlace.', 'screen', 'Letras sin tilde, números y `/ _ = & . -`, hasta 200.');
    return { shared: true };
  }

  /** Quien mira se entera de lo que guarda la propia app. `cambiar(tipo)` hace de otra pantalla que guardó algo. */
  const observadores = [];
  function cambiar(tipo = null) {
    for (const o of observadores) {
      if (o.reloj || (tipo !== null && o.tipos && !o.tipos.includes(tipo))) continue;
      o.reloj = setTimeout(() => { o.reloj = null; if (observadores.includes(o)) o.leer(); }, 50);
    }
  }
  function observar(types, leer) {
    if (typeof leer !== 'function') throw falla(0, 'param_invalid', 'Falta la función que vuelve a leer.', 'callback');
    const o = { tipos: types === undefined || types === null || types === '*' ? null : [types].flat(), leer, reloj: null };
    if (o.tipos?.some((t) => typeof t !== 'string' || !t)) throw falla(0, 'param_invalid', 'Cada tipo es un texto, el de `data` en meteor.json.', 'type');
    observadores.push(o);
    return () => { if (observadores.includes(o)) observadores.splice(observadores.indexOf(o), 1); };
  }
  async function llamar(operacion, input) {
    const tipo = input?.type ?? registros.find((r) => r.id === input?.id)?.type ?? null;
    const r = await call(operacion, input);
    if (operacion.startsWith('records.') && ESCRITURAS.has(operacion)) cambiar(tipo);
    return r;
  }

  const meteor = Object.freeze({
    ready: escenario === 'sin-conexion' ? Promise.reject(falla(0, 'timeout', 'Met no respondió a tiempo. Abre esta app desde Met.')) : Promise.resolve(Object.freeze({ theme: tema === 'dark' ? 'dark' : 'light', language: 'es', ...(pantalla ? { screen: pantalla } : {}) })),
    datos: Object.freeze({ call: (o, i) => avisar(o, llamar(o, i)) }),
    flows: Object.freeze({
      run: (n, i, o) => avisar(`flows.run ${n}`, correr(n, i, o)),
      result: async (id) => corridas.get(id) ?? Promise.reject(falla(404, 'run_not_found', 'No hay una corrida tuya con ese id en esta app.', 'run_id')),
    }),
    actions: Object.freeze({
      run: (n, i, o) => avisar(`actions.run ${n}`, hacer(n, i, o)),
      result: async (id) => [...hechas.values()].find((h) => h.salida.action_id === id)?.salida ?? Promise.reject(falla(404, 'action_not_found', 'No hay una acción con ese id en esta app.', 'action_id')),
    }),
    files: Object.freeze({ pick: (o) => avisar('files.pick', escogerArchivo(o)), open: (ref) => avisar('files.open', abrirArchivo(ref)), importRecords: (t) => avisar('files.importRecords', traerRegistros(t)), exportRecords: (t) => avisar('files.exportRecords', sacarRegistros(t)), thumbs: (r) => avisar('files.thumbs', miniaturas(r)), pdf: (n, c) => avisar(`files.pdf ${n}`, armarPdf(n, c)), download: (r) => avisar('files.download', descargar(r)) }),
    links: Object.freeze({ open: (u) => avisar('links.open', abrirEnlace(u)) }),
    screen: Object.freeze({ share: (p) => avisar('screen.share', compartir(p)) }),
    records: Object.freeze({ watch: observar }),
  });
  meteor.ready.catch(() => {});
  return { meteor, llamadas, registros, items, cambiar };
}
