/**
 * Datos de ejemplo desde los campos declarados: `npm run datos`. Si hay `pruebas/ejemplos.mjs`, manda lo que diga.
 * Escribe `meteor/datos-de-ejemplo.json`, que usan `npm run dev` y `npm run probar`. Todo es
 * inventado. Puedes cambiarlo a mano: no se vuelve a escribir si ya existe, salvo con `--otra-vez`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { campoDelMapa, rutaDelManifiesto } from './tipos.mjs';

const RAIZ = new URL('../', import.meta.url);
const POR_TIPO = 12;
const DIA = 864e5;
const EJEMPLOS = ['Mesa de trabajo', 'Silla alta', 'Lámpara de pie', 'Estante grande', 'Puerta corrediza', 'Caja de repuestos'];

/** El valor de la fila `i`. `ids` dice qué registros hay ya de cada tipo, para los campos `ref`. */
function valor(nombre, c, i, ids, hoy) {
  const dia = new Date(hoy + (i - 4) * DIA).toISOString();
  if (c.type === 'text') return `${EJEMPLOS[i % EJEMPLOS.length]} ${i + 1}`.slice(0, c.max ?? 200);
  if (c.type === 'number') {
    const min = c.min ?? 0;
    return Math.min(c.max ?? Infinity, min + ((i * 7) % 20) * (/precio|valor|total|monto|costo|saldo/i.test(nombre) ? 5000 : 1));
  }
  if (c.type === 'boolean') return i % 2 === 0;
  if (c.type === 'date') return dia.slice(0, 10);
  if (c.type === 'datetime') return dia;
  if (c.type === 'select') return c.options[i % c.options.length];
  if (c.type === 'ref') return ids[c.to]?.[i % ids[c.to].length];
  if (c.type === 'file') return `archivo-de-ejemplo-${i + 1}`;
  return { ejemplo: i + 1 };
}

/** Primero los tipos a los que otros apuntan: el kit de prueba da los `id` en este mismo orden. */
function enOrden(tipos) {
  const listos = [];
  const poner = (n, camino = []) => {
    if (listos.includes(n) || camino.includes(n) || !tipos[n]) return;
    for (const c of Object.values(tipos[n].fields)) if (c.type === 'ref') poner(c.to, [...camino, n]);
    listos.push(n);
  };
  Object.keys(tipos).forEach((n) => poner(n));
  return listos;
}

/** `sueltos`: registros sin tipo, los que guarda `records.create`. */
export function generar(manifiesto, mapa = null, hoy = Date.now(), sueltos = null) {
  const tipos = manifiesto.data?.types ?? {};
  const ids = {};
  const records = sueltos ? { '': sueltos } : {};
  let id = 1 + (sueltos?.length ?? 0);
  for (const n of enOrden(tipos)) {
    records[n] = Array.from({ length: POR_TIPO }, (_, i) => {
      const data = Object.fromEntries(
        Object.entries(tipos[n].fields)
          .filter(([, c]) => c.required || i % 4 !== 3) // una de cada cuatro filas, sin lo opcional
          .map(([k, c]) => [k, valor(k, c, i, ids, hoy)])
          .filter(([, v]) => v !== undefined),
      );
      return { key: tipos[n].key ? `${n}-${i + 1}` : null, data };
    });
    ids[n] = records[n].map(() => id++);
  }
  const items = {};
  const collections = {}; // sus campos, para que el kit de prueba filtre y responda schema.get
  for (const c of mapa?.collections ?? []) {
    collections[c.code] = {
      name: c.name,
      fields: Object.fromEntries(Object.entries(c.fields).map(([k, linea]) => {
        const { tipo, obligatorio, opciones } = campoDelMapa(linea);
        return [k, { type: tipo, required: obligatorio, ...(opciones.length ? { options: opciones } : {}) }];
      })),
    };
    items[c.code] = Array.from({ length: POR_TIPO }, (_, i) =>
      Object.fromEntries(
        Object.entries(c.fields).map(([k, linea]) => {
          const { tipo, opciones } = campoDelMapa(linea);
          const t = opciones.length ? 'select' : ['number', 'currency'].includes(tipo) ? 'number' : tipo === 'boolean' ? 'boolean' : tipo === 'date' || tipo === 'datetime' ? tipo : 'text';
          return [k, valor(k, { type: t, options: opciones }, i, ids, hoy)];
        }),
      ),
    );
  }
  const contacts = Array.from({ length: 30 }, (_, i) => ({
    id: i + 1, name: `Contacto ${i + 1}`, phone: null, email: null, tags: i % 3 === 0 ? ['vip'] : [], last_message_at: null, created_at: new Date(hoy - i * DIA).toISOString(),
  }));
  return { records, items, collections, contacts, bookings: [], flows: Object.fromEntries((manifiesto.flows ?? []).map((f) => [f.name, { ok: true }])) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const leer = (r) => JSON.parse(readFileSync(new URL(r, RAIZ), 'utf8'));
  const salida = new URL('meteor/datos-de-ejemplo.json', RAIZ);
  if (existsSync(salida) && !process.argv.includes('--otra-vez')) console.log('meteor/datos-de-ejemplo.json ya existe. Para rehacerlo: npm run datos -- --otra-vez');
  else {
    mkdirSync(new URL('meteor/', RAIZ), { recursive: true });
    const mapa = existsSync(new URL('meteor/mapa.json', RAIZ)) ? leer('meteor/mapa.json') : null;
    const ejemplos = new URL('pruebas/ejemplos.mjs', RAIZ);
    // Una lista son los registros sin tipo. Un objeto (`records`, `contacts`, `actions`…) reemplaza lo que se arma solo.
    const suyos = existsSync(ejemplos) ? (await import(ejemplos.href)).default(Date.now()) : null;
    const [sueltos, propios] = Array.isArray(suyos) ? [suyos, {}] : [null, suyos ?? {}];
    writeFileSync(salida, `${JSON.stringify({ ...generar(leer(rutaDelManifiesto()), mapa, Date.now(), sueltos), ...propios }, null, 2)}\n`);
    console.log('meteor/datos-de-ejemplo.json listo.');
  }
}
