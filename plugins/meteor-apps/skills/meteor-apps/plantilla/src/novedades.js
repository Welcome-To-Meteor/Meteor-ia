/**
 * Lo que hace la app con sus datos, sin pantalla: así se prueba con `node --test`.
 *
 * Usa solo lo que se aprueba en la cuenta real: leer y agregar. Lo anotado no se cambia ni se borra:
 * «resuelta» es otro registro que apunta al primero. Como la lista llega de lo más nuevo a lo más viejo,
 * lo que resuelve una novedad siempre llega antes que ella.
 */
export const CLASES = { visita: 'Visita', entrega: 'Entrega', novedad: 'Novedad' };

/**
 * @typedef {{ id: number, data: any, created_at: string }} Registro
 * @typedef {{ id: number, clase: keyof typeof CLASES, texto: string, cliente: number | null, cuando: string, estado: 'pendiente' | 'resuelta' | null }} Novedad
 */

/**
 * Lee de lo más nuevo a lo más viejo, de a 100. Si queda más, devuelve el cursor para seguir.
 * @param {{ cursor?: string, paginas?: number }} [desde]
 * @returns {Promise<{ registros: Registro[], cursor?: string }>}
 */
export async function leer({ cursor, paginas = 3 } = {}) {
  /** @type {Registro[]} */
  const registros = [];
  for (let i = 0; i < paginas; i += 1) {
    const p = await window.meteor.datos.call('records.list', { limit: 100, starting_after: cursor });
    registros.push(...p.data);
    cursor = p.next_cursor;
    if (!cursor) break;
  }
  return { registros, cursor };
}

/** De los registros a lo que se muestra. Lo que no tiene la forma de esta app se deja pasar. @param {Registro[]} registros @returns {Novedad[]} */
export function armar(registros) {
  const resueltas = new Set(registros.filter((r) => r.data?.clase === 'resuelta').map((r) => r.data.de));
  return registros
    .filter((r) => Object.hasOwn(CLASES, r.data?.clase) && typeof r.data.texto === 'string')
    .map((r) => ({
      id: r.id,
      clase: r.data.clase,
      texto: r.data.texto,
      cliente: r.data.contact_id ?? null,
      cuando: r.created_at,
      estado: !r.data.pendiente ? null : resueltas.has(r.id) ? 'resuelta' : 'pendiente',
    }));
}

/** @param {{ clase: string, texto: string, pendiente: boolean, cliente?: number | null }} n */
export function anotar({ clase, texto, pendiente, cliente }) {
  return window.meteor.datos.call('records.create', { data: { clase, texto: texto.trim(), pendiente, ...(cliente ? { contact_id: cliente } : {}) } });
}

/** Si dos personas la resuelven a la vez quedan dos registros y se ve igual. @param {number} id */
export function resolver(id) {
  return window.meteor.datos.call('records.create', { data: { clase: 'resuelta', de: id } });
}

/** Los clientes por su `id`. `null` si la persona no puede verlos: la app sirve igual, sin ese campo. @returns {Promise<Map<number, string> | null>} */
export async function leerClientes() {
  const nombres = new Map();
  let cursor;
  try {
    for (let i = 0; i < 10; i += 1) {
      const p = await window.meteor.datos.call('contacts.list', { limit: 100, starting_after: cursor });
      for (const c of p.data) nombres.set(c.id, c.name || `Contacto n.º ${c.id}`);
      cursor = p.next_cursor;
      if (!cursor) break;
    }
  } catch (e) {
    if (e.code === 'operation_not_granted') return null;
    throw e;
  }
  return nombres;
}

/** Para buscar sin que importen las tildes ni las mayúsculas. @param {string} t */
export const sinTildes = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Busca en lo que ya se leyó, por texto o por cliente.
 * @param {Novedad[]} novedades
 * @param {{ busca?: string, clase?: string, soloPendientes?: boolean, nombres?: Map<number, string> | null }} filtro
 */
export function filtrar(novedades, { busca = '', clase = '', soloPendientes = false, nombres = null }) {
  const palabras = sinTildes(busca).split(/\s+/).filter(Boolean);
  return novedades.filter((n) => {
    if (clase && n.clase !== clase) return false;
    if (soloPendientes && n.estado !== 'pendiente') return false;
    const donde = sinTildes(`${n.texto} ${(n.cliente && nombres?.get(n.cliente)) || ''}`);
    return palabras.every((p) => donde.includes(p));
  });
}

/** Agrupa por día, en la hora de quien mira. @param {Novedad[]} novedades @param {Date} [ahora] @returns {Array<{ dia: string, filas: Novedad[] }>} */
export function porDia(novedades, ahora = new Date()) {
  const ayer = new Date(ahora);
  ayer.setDate(ayer.getDate() - 1);
  /** @type {Map<string, Novedad[]>} */
  const dias = new Map();
  for (const n of novedades) {
    const d = new Date(n.cuando);
    const dia = d.toDateString() === ahora.toDateString() ? 'Hoy' : d.toDateString() === ayer.toDateString() ? 'Ayer' : d.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
    dias.set(dia, [...(dias.get(dia) ?? []), n]);
  }
  return [...dias].map(([dia, filas]) => ({ dia, filas }));
}
