/**
 * Lo que un alumno ve de la academia, y lo que hace el equipo para que lo vea. Un alumno solo lee registros suyos: la clase y el puesto
 * son del equipo, así que a cada quien se le guarda su copia (`mi_clase`) con lo justo.
 * @typedef {import('./meteor').MiClase} MiClase
 * @typedef {import('./meteor').Pedido} Pedido
 * @typedef {import('./academia.js').Dia} Dia
 */
/** @type {(operation: string, input?: any) => Promise<any>} */
const call = (operation, input) => window.meteor.datos.call(/** @type {any} */ (operation), input);
const TOPE_DE_PAGINAS = 10;
const LOTE = 25;

/** Todas las páginas, hasta diez. @param {string} type @param {any[]} where @param {[string, 'asc' | 'desc']} [order] @returns {Promise<any[]>} */
export async function consulta(type, where, order) {
  const filas = [];
  let cursor;
  for (let n = 0; n < TOPE_DE_PAGINAS; n += 1) {
    const r = await call('records.query', { type, where: JSON.stringify(where), ...(order ? { order: JSON.stringify(order) } : {}), limit: 100, starting_after: cursor });
    filas.push(...r.data);
    if (!r.has_more) break;
    cursor = r.next_cursor;
  }
  return filas;
}

/** ¿La abrió un alumno? Meteor lo sabe por cómo entró: la app nunca se lo pregunta. */
export const esAlumno = async () => (await call('me.get')).data.type === 'customer';

// ── Lo que hace el alumno ────────────────────────────────────────────────────
const UN_DIA = 24 * 36e5;
/** Sus clases que no han terminado. @returns {Promise<MiClase[]>} */
export const misClases = async (ahora = Date.now()) => (await consulta('mi_clase', [['inicio', 'gte', new Date(ahora - UN_DIA).toISOString()]], ['inicio', 'asc'])).filter((c) => Date.parse(c.data.fin) > ahora);
/** Manda solo su campo: lo demás no lo puede cambiar. @param {MiClase} c @param {'voy' | 'no_puedo'} respuesta */
export const responder = (c, respuesta) => call('records.update', { id: c.id, version: c.version, data: { respuesta } });
/** @returns {Promise<Pedido[]>} */
export const misPedidos = async () => (await consulta('pedido', [])).slice(0, 10);
/** @param {{ que: string, dia: string }} p */
export const pedir = ({ que, dia }) => call('records.insert', { type: 'pedido', data: { que, ...(dia ? { dia } : {}) } });

// ── Lo que hace el equipo ────────────────────────────────────────────────────
/** @param {{ desde: string, hasta: string }} b @returns {Promise<(MiClase & { for_contact: number | null })[]>} */
export const loQueVen = ({ desde, hasta }) => consulta('mi_clase', [['inicio', 'gte', desde], ['inicio', 'lt', hasta]]);

/**
 * Lo que falta para que cada alumno vea lo que de verdad pasa: copias por crear, y copias que ya no dicen la verdad.
 * Lo que ya terminó no cuenta, porque el alumno no lo ve. Tampoco un contacto que ya no está: `existe` lo dice.
 * @param {Pick<Dia, 'clases' | 'puestos'>} dia @param {(MiClase & { for_contact: number | null })[]} vistas @param {(id: string) => string} salon @param {(contacto: number) => boolean} [existe]
 */
export function porMostrar({ clases, puestos }, vistas, salon, existe = () => true, ahora = Date.now()) {
  const clave = (/** @type {number} */ clase, /** @type {number | null} */ contacto) => `${clase}|${contacto}`;
  const ya = new Map(vistas.map((v) => [clave(Number(v.key), v.for_contact), v]));
  /** @type {any[]} */
  const operaciones = [];
  const van = new Set();
  for (const p of puestos) {
    const c = clases.find((x) => x.id === p.data.clase);
    if (!c) continue;
    const k = clave(c.id, p.data.contacto);
    van.add(k);
    if (Date.parse(c.data.fin) <= ahora) continue;
    const datos = { clase: c.id, nombre: c.data.nombre, salon: salon(c.data.salon), inicio: c.data.inicio, fin: c.data.fin, estado: 'programada' };
    const v = ya.get(k);
    if (!v && !existe(p.data.contacto)) continue;
    if (!v) operaciones.push({ op: 'insert', type: 'mi_clase', key: String(c.id), for_contact: p.data.contacto, data: datos });
    else if (v.data.estado !== 'programada' || v.data.nombre !== datos.nombre || v.data.salon !== datos.salon || Date.parse(v.data.inicio) !== Date.parse(datos.inicio) || Date.parse(v.data.fin) !== Date.parse(datos.fin)) {
      operaciones.push({ op: 'update', id: v.id, version: v.version, data: { ...datos, ...(v.data.respuesta ? { respuesta: v.data.respuesta } : {}) } });
    }
  }
  // Lo quitaron, o cancelaron la clase: se le dice. No se borra, para que no desaparezca sin explicación.
  for (const [k, v] of ya) if (!van.has(k) && v.data.estado === 'programada' && Date.parse(v.data.fin) > ahora) operaciones.push({ op: 'update', id: v.id, version: v.version, data: { ...v.data, estado: 'cancelada' } });
  return operaciones;
}

/** Lo guarda, de a 25. Un contacto que ya no está no frena a los demás. @returns {Promise<number>} cuántos no se pudieron */
export async function mostrarles(/** @type {any[]} */ operaciones) {
  let fallaron = 0;
  for (let i = 0; i < operaciones.length; i += LOTE) {
    const lote = operaciones.slice(i, i + LOTE);
    try {
      await call('records.batch', { operations: lote });
    } catch (/** @type {any} */ e) {
      if (!['not_found', 'key_taken', 'version_conflict'].includes(e.code)) throw e;
      for (const o of lote) await call('records.batch', { operations: [o] }).catch((/** @type {any} */ x) => { if (!['not_found', 'key_taken', 'version_conflict'].includes(x.code)) throw x; fallaron += 1; });
    }
  }
  return fallaron;
}

/** Sin responder todavía, los más viejos primero. @returns {Promise<(Pedido & { for_contact: number | null })[]>} */
export const pedidosNuevos = async () => (await consulta('pedido', [])).filter((p) => !p.data.estado).reverse();
/** @param {Pedido} p @param {'listo' | 'no_hay'} estado */
export const cerrarPedido = (p, estado) => call('records.update', { id: p.id, version: p.version, data: { ...p.data, estado } });
