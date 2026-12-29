/** Los precios de la academia: los que muestra la página pública. */
import { consulta } from './para-alumnos.js';

/** @type {(operation: string, input?: any) => Promise<any>} */
const call = (operation, input) => window.meteor.datos.call(/** @type {any} */ (operation), input);

/** En el orden en que se guardaron. */
export const leerPlanes = async () => (await consulta('plan', [])).sort((a, b) => a.id - b.id);

/** «$ 180.000», «180000» o «180.000» → 180000. Lo que no es un precio, `null`: nunca se guarda un cero por error. @param {string} texto */
export function valorDe(texto) {
  const limpio = texto.trim().replace(/^\$\s*/, '');
  return /^(\d+|\d{1,3}(\.\d{3})+)$/.test(limpio) ? Number(limpio.replaceAll('.', '')) : null;
}
export const enPesos = (/** @type {number} */ n) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);

/** Crea un plan, o cambia el que ya estaba. @param {{ nombre: string, valor: number, detalle: string }} datos @param {any} [antes] */
export function guardarPlan({ nombre, valor, detalle }, antes) {
  const data = { nombre, valor, ...(detalle ? { detalle } : {}) };
  return antes ? call('records.update', { id: antes.id, version: antes.version, data }) : call('records.insert', { type: 'plan', data });
}
/** Lo borra, y devuelve cómo deshacerlo. */
export async function borrarPlan(/** @type {any} */ p) {
  await call('records.delete', { id: p.id, version: p.version });
  return () => call('records.insert', { type: 'plan', data: p.data });
}
