/**
 * Lo que hace la app con sus datos, sin pantalla: así se prueba con `node --test`.
 * @typedef {import('./meteor').Gasto} Gasto
 */
const PENDIENTES = JSON.stringify([['estado', 'eq', 'pendiente']]);

/**
 * Los gastos por revisar, del más nuevo al más viejo.
 * @param {string} [cursor]
 * @returns {Promise<import('./meteor').Pagina<Gasto>>}
 */
export function pendientes(cursor) {
  return window.meteor.datos.call('records.query', { type: 'gasto', where: PENDIENTES, order: JSON.stringify(['fecha', 'desc']), limit: 50, starting_after: cursor });
}

/**
 * Cuánto falta por revisar y en qué. Suma la base: la app no lee los gastos para esto.
 * @returns {Promise<{ total: number, porCategoria: Array<{ categoria: string, valor: number, cuantos: number }> }>}
 */
export async function resumen() {
  const { data } = await window.meteor.datos.call('records.aggregate', { type: 'gasto', where: PENDIENTES, measures: JSON.stringify([['sum', 'valor'], ['count']]), group_by: 'categoria' });
  const porCategoria = data.map((g) => ({ categoria: g.group ?? 'otro', valor: Number(g.values.sum_valor ?? 0), cuantos: Number(g.values.count) }));
  return { total: porCategoria.reduce((t, g) => t + g.valor, 0), porCategoria };
}

/**
 * «12.500», «12,500» o «12500» son doce mil quinientos. Sin centavos. Lo dudoso no se adivina: «0.500» y «1.250,000» dan `null`.
 * @param {string} texto
 * @returns {number | null} `null` si no es un valor mayor que cero.
 */
export function leerValor(texto) {
  const limpio = texto.trim();
  if (!/^[1-9](\d*|\d{0,2}(\.\d{3})+|\d{0,2}(,\d{3})+)$/.test(limpio)) return null;
  const n = Number(limpio.replace(/[.,]/g, ''));
  return Number.isSafeInteger(n) ? n : null;
}

/** @param {{ concepto: string, valor: number, categoria: Gasto['data']['categoria'], fecha: string, recibo?: string }} gasto */
export function anotar({ recibo, ...gasto }) {
  return window.meteor.datos.call('records.insert', { type: 'gasto', data: { ...gasto, estado: 'pendiente', ...(recibo ? { recibo } : {}) } });
}

/**
 * Marca un gasto como revisado. Si otra persona lo cambió antes, falla con `version_conflict` y no pisa lo suyo.
 * @param {Gasto} gasto
 */
export function revisar(gasto) {
  return window.meteor.datos.call('records.update', { id: gasto.id, version: gasto.version, data: { ...gasto.data, estado: 'revisado' } });
}
