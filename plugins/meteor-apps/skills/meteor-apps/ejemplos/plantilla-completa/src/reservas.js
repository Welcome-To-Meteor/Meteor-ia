/**
 * Lo que hace la app con sus datos, sin pantalla: así se prueba con `node --test`.
 * Los tipos salen de meteor.json: `npm run tipos`.
 * @typedef {import('./meteor').Reserva} Reserva
 */
/**
 * Las reservas desde un momento, de la primera a la última.
 * @param {{ desde: string, estado?: 'pendiente' | 'confirmada', cursor?: string }} filtro
 * @returns {Promise<import('./meteor').Pagina<Reserva>>}
 */
export function listar({ desde, estado, cursor }) {
  const where = [['inicio', 'gte', desde], ...(estado ? [['estado', 'eq', estado]] : [])];
  return window.meteor.datos.call('records.query', { type: 'reserva', where: JSON.stringify(where), order: JSON.stringify(['inicio', 'asc']), limit: 50, starting_after: cursor });
}

/**
 * Guarda una reserva. La clave es la silla y la hora: si dos personas la piden a la vez, una sola gana.
 * @param {{ silla: string, inicio: string, notas?: string }} datos
 * @returns {Promise<boolean>} `false` si esa silla ya estaba tomada a esa hora.
 */
export async function reservar({ silla, inicio, notas }) {
  try {
    await window.meteor.datos.call('records.insert', { type: 'reserva', key: `${silla}|${inicio}`, data: { silla, inicio, estado: 'pendiente', ...(notas ? { notas } : {}) } });
    return true;
  } catch (e) {
    if (e.code === 'key_taken') return false;
    throw e;
  }
}

/**
 * Confirma y corre el flujo que avisa. Si alguien la cambió antes, falla con `version_conflict`.
 * @param {Reserva} reserva
 */
export async function confirmar(reserva) {
  await window.meteor.datos.call('records.update', { id: reserva.id, version: reserva.version, data: { ...reserva.data, estado: 'confirmada' } });
  // La misma llave en un reintento: el flujo no avisa dos veces.
  return window.meteor.flows.run('confirmar-reserva', { reserva: reserva.id }, { idempotencyKey: `confirmar-${reserva.id}` });
}
