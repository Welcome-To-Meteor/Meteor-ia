/**
 * Tipos desde lo declarado, para no adivinar un campo: `npm run tipos`.
 * Lee `public/meteor.json` (`data`, `flows` y `actions`) y `meteor/mapa.json` (lo que devolvió met_app_map) y
 * escribe `src/meteor.d.ts`. No lo edites a mano.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RAIZ = new URL('../', import.meta.url);
const leer = (r) => JSON.parse(readFileSync(new URL(r, RAIZ), 'utf8'));
/** Con build, `public/meteor.json`. Una app sin construir lo lleva en `dist/`. */
export const rutaDelManifiesto = () => (existsSync(new URL('public/meteor.json', RAIZ)) ? 'public/meteor.json' : 'dist/meteor.json');
const texto = (v) => JSON.stringify(String(v));
const nombreDe = (s) => `${s}`.split(/[^A-Za-z0-9]+/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join('') || 'Tipo';
const clave = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : texto(k));

const DE_DATA = { text: 'string', number: 'number', boolean: 'boolean', date: 'string', datetime: 'string', ref: 'number', file: 'string', json: 'unknown' };
/** Los tipos de campo de una colección que no son texto. Lo que no esté aquí queda `unknown`. */
const DE_COLECCION = { text: 'string', prompt: 'string', email: 'string', url: 'string', date: 'string', datetime: 'string', number: 'number', currency: 'number', boolean: 'boolean' };

const campo = (n, tipo, obligatorio, nota) => `${nota ? `    /** ${nota.replaceAll('*/', '')} */\n` : ''}    ${clave(n)}${obligatorio ? '' : '?'}: ${tipo};`;
const deData = (c) => (c.type === 'select' ? c.options.map(texto).join(' | ') : (DE_DATA[c.type] ?? 'unknown'));

/** Un campo del mapa: `select! [libre | tomada]`, `item [12]`, `number`. */
export function campoDelMapa(linea) {
  const m = /^([^!\s[]*)(!)?(?: \[(.*)\])?$/s.exec(linea) ?? [];
  const [, tipo = '', obligatorio, detalle] = m;
  return { tipo, obligatorio: obligatorio === '!', opciones: tipo === 'select' && detalle ? detalle.split(' | ') : [] };
}

/** Cada operación con su entrada y su respuesta. Las demás salen con `any`. */
const CON_FIRMA = [
  ['records.aggregate', '(o: "records.aggregate", i: { type: T; measures: string; where?: string; group_by?: string }): Promise<{ data: Array<{ group: string | null; values: Record<string, number | string | null> }>; has_more: boolean }>'],
  ['records.batch', '(o: "records.batch", i: { operations: Cambio[] }): Promise<{ data: Array<{ op: "insert" | "update" | "delete"; id: number; version: number | null; created_by: string | null }> }>'],
  ['me.get', '(o: "me.get"): Promise<{ data: { id: string | null; type: "team" | "customer"; operations: string[] } }>'],
  ['usage.get', '(o: "usage.get"): Promise<{ data: { records: Uso; bytes: Uso; runs_today: Uso; files_bytes: Uso; aggregates_per_minute: Uso & { app_used: number; app_limit: number } } }>'],
  ['schema.get', '(o: "schema.get"): Promise<{ data: { types: Record<string, unknown>; collections: Array<{ code: string; name: string; fields: Array<{ key: string; label: string; type: string; required: boolean; options?: string[] }> }> } }>'],
  ['records.query', '<K extends T>(o: "records.query", i: { type: K; for_contact?: number } & Filtrar & Paginar): Promise<Pagina<Registro<Tipos[K]>>>'],
  ['records.find', '<K extends T>(o: "records.find", i: { type: K; key?: string } & Paginar): Promise<Pagina<Registro<Tipos[K]>>>'],
  ['records.insert', '<K extends T>(o: "records.insert", i: { type: K; key?: string; data: Tipos[K]; for_contact?: number }): Promise<{ data: { id: number; version: number; created_at: string } }>'],
  ['records.update', '(o: "records.update", i: { id: number; version: number; data: Tipos[T] }): Promise<{ data: { id: number; version: number; updated_at: string } }>'],
  ['records.delete', '(o: "records.delete", i: { id: number; version: number; forever?: boolean }): Promise<{ data: { id: number; deleted_at: string } }>'],
  ['records.restore', '(o: "records.restore", i: { id: number }): Promise<{ data: { id: number; version: number; updated_at: string } }>'],
  ['items.list', '<K extends C>(o: "items.list", i: { collection: K; status?: string } & Paginar): Promise<Pagina<{ id: number; collection: string; status: string; data: Colecciones[K]; created_at: string; updated_at: string }>>'],
  ['items.query', '<K extends C>(o: "items.query", i: { collection: K } & Filtrar & Paginar): Promise<Pagina<{ id: number; collection: string; status: string; data: Colecciones[K]; created_at: string; updated_at: string }>>'],
];

/** Lo que devuelve cada acción de Meteor. */
const SALIDA_DE_ACCION = {
  'team.notify': '{ accepted: true }',
  'whatsapp.notify': '{ message_id: number }',
  'contacts.set_stage': '{ contact_id: number }',
  'bookings.slots': '{ event_type_id: number; duration_min: number; timezone: string; slots: Array<{ starts_at: string; ends_at: string }> }',
  'bookings.create': '{ booking_id: number }',
  'contacts.find_or_create': '{ contact_id: number; created: boolean }',
  'approvals.request': '{ request_id: string }',
  'items.create': '{ item_id: number; updated_at: string }',
  'items.update': '{ item_id: number; updated_at: string }',
  'payments.link': '{ payment_id: string }',
  'payments.status': "{ status: 'awaiting_approval' | 'rejected' | 'expired' | 'creating' | 'not_created' | 'outcome_unknown' | 'pending' | 'paid' | 'test_paid' | 'refunded' | 'partially_refunded' | 'link_expired' | 'unverifiable'; url: string | null; amount: number; currency: 'COP'; needs_transaction_id: boolean }",
  'ai.summarize': '{ summary: string }',
  'ai.ask_met': '{ answer: string }',
  'approvals.get': "{ status: 'pending' | 'approved' | 'rejected' | 'expired'; decided_at: string | null; expires_at: string }",
};

/** Lo que trae cada consulta de `connections.read`. Copia del catálogo de Meteor: una prueba falla si envejece. */
export const DE_CONEXION = {
  'shopify.orders.list': { id: 'string', number: 'string', total: 'number', currency: 'string', payment_status: 'string', shipping_status: 'string', items: 'string', created_at: 'string', updated_at: 'string' },
  'shopify.products.list': { id: 'string', name: 'string', status: 'string', stock: 'number', price_from: 'number', price_to: 'number', currency: 'string', updated_at: 'string' },
  'woocommerce.products.list': { id: 'number', name: 'string', sku: 'string', status: 'string', price: 'number', regular_price: 'number', sale_price: 'number', stock_status: 'string', stock: 'number' },
  'alegra.invoices.list': { id: 'string', number: 'string', date: 'string', due_date: 'string', total: 'number', balance: 'number', status: 'string' },
  'siigo.invoices.list': { id: 'string', number: 'string', date: 'string', due_date: 'string', total: 'number', balance: 'number', voided: 'boolean' },
};
const salidaDe = (a) => {
  if (a.use === 'ai.classify') return `{ answer: ${(a.answers ?? []).map(texto).join(' | ') || 'string'} | null }`;
  const campos = a.use === 'connections.read' ? DE_CONEXION[a.connection?.operation] : null;
  if (!campos) return SALIDA_DE_ACCION[a.use] ?? 'any';
  return `{ items: Array<{ ${(a.connection.fields ?? []).map((f) => `${clave(f)}: ${campos[f] ?? 'unknown'} | null`).join('; ')} }>; next_cursor: string | null }`;
};

export function generar(manifiesto, mapa = null) {
  const tipos = Object.entries(manifiesto.data?.types ?? {});
  const flujos = manifiesto.flows ?? [];
  const acciones = manifiesto.actions ?? [];
  const documentos = manifiesto.documents ?? [];
  const permisos = (manifiesto.permissions ?? []).map((p) => p.operation);
  const colecciones = mapa?.collections ?? [];
  return `// Lo escribe \`npm run tipos\` desde meteor.json y meteor/mapa.json. No lo edites a mano.
export interface Archivo { ref: string; name: string; type: string; size: number }
interface Par { label: string; value: string }
export interface Documento { language?: 'es' | 'en'; number?: string; date?: string; to?: { name: string; lines?: string[] }; fields?: Par[]; table?: { columns: string[]; rows: (string | number | null)[][] }; totals?: Par[]; text?: string; signature?: string }
export interface Registro<D> { id: number; type: string; key: string | null; version: number; data: D; created_by: string | null; created_at: string; updated_at: string; for_contact?: number | null }
export interface Pagina<T> { data: T[]; has_more: boolean; next_cursor?: string }
export interface Problema { field: string | null; code: string; expected: unknown; hint: string }
export interface ErrorDeMeteor extends Error { status: number; code: string; param: string | null; hint?: string | null; reason?: string; problems?: Problema[]; request_id: string | null }

/** Tus registros: el nombre es el \`type\`. */
export interface Tipos {
${tipos.map(([n, t]) => `  ${clave(n)}: {\n${Object.entries(t.fields).map(([k, c]) => campo(k, deData(c), c.required, c.index ? 'con índice: se filtra y se ordena' : '')).join('\n')}\n  };`).join('\n') || '  [tipo: string]: Record<string, unknown>;'}
}
${tipos.map(([n]) => `export type ${nombreDe(n)} = Registro<Tipos[${texto(n)}]>;`).join('\n')}

/** Las colecciones de la cuenta: el nombre es su \`code\`. */
export interface Colecciones {
${colecciones.map((c) => `  /** ${String(c.name).replaceAll('*/', '')} */\n  ${clave(c.code)}: {\n${Object.entries(c.fields).map(([k, l]) => { const x = campoDelMapa(l); return campo(k, x.opciones.length ? x.opciones.map(texto).join(' | ') : (DE_COLECCION[x.tipo] ?? 'unknown'), x.obligatorio, x.tipo); }).join('\n')}\n  };`).join('\n') || '  [code: string]: Record<string, unknown>;'}
}

/** Los flujos que declaraste y lo que reciben. */
export interface Flujos {
${flujos.map((f) => `  ${clave(f.name)}: {\n${Object.entries(f.input ?? {}).map(([k, c]) => campo(k, deData(c), c.required)).join('\n')}\n  };`).join('\n') || '  [nombre: string]: Record<string, unknown>;'}
}

/** Lo que le pides hacer a Meteor, lo que recibe cada acción y lo que devuelve. */
export interface Acciones {
${acciones.map((a) => `  /** ${String(a.use).replaceAll('*/', '')} */\n  ${clave(a.name)}: { input: {\n${Object.entries(a.input ?? {}).map(([k, c]) => campo(k, deData(c), c.required)).join('\n')}\n  }; output: ${salidaDe(a)} };`).join('\n') || '  [nombre: string]: { input: Record<string, unknown>; output: any };'}
}

type T = keyof Tipos & string;
type C = keyof Colecciones & string;
interface Paginar { limit?: number; starting_after?: string }
/** «where» y «order» son listas en texto: JSON.stringify([...]). */
interface Filtrar { where?: string; order?: string }
type Cambio<K extends T = T> = { [P in K]: { op: 'insert'; type: P; key?: string; data: Tipos[P]; for_contact?: number } }[K] | { op: 'update'; id: number; version: number; data: Tipos[K] } | { op: 'delete'; id: number; version: number };
interface Uso { used: number | null; limit: number | null }
interface Operaciones {
${CON_FIRMA.filter(([o]) => permisos.includes(o)).map(([, firma]) => `  ${firma};`).join('\n')}
${permisos.filter((o) => !CON_FIRMA.some(([f]) => f === o)).map((o) => `  (o: ${texto(o)}, i?: Record<string, unknown>): Promise<any>;`).join('\n')}
}

declare global {
  interface Window {
    meteor: {
      ready: Promise<{ theme: 'light' | 'dark'; language: 'es' | 'en'; /** La pantalla del enlace con el que llegó. */ screen?: string }>;
      datos: { call: Operaciones };
      flows: {
        run<K extends keyof Flujos & string>(name: K, input: Flujos[K], o?: { idempotencyKey?: string }): Promise<{ status: 'ok'; run_id: string; output: any } | { status: 'running'; run_id: string }>;
        result(run_id: string): Promise<{ status: 'ok'; run_id: string; output: any } | { status: 'running'; run_id: string }>;
      };
      /** «idempotencyKey» es obligatoria si la acción cambia algo o usa inteligencia artificial. Con «outcome_unknown» no la repitas. */
      actions: {
        run<K extends keyof Acciones & string>(name: K, input: Acciones[K]['input'], o?: { idempotencyKey?: string }): Promise<{ status: 'ok'; action_id: string; output: Acciones[K]['output'] } | { status: 'running'; action_id: string }>;
        result(action_id: string): Promise<{ status: 'ok'; action_id: string; output: any } | { status: 'running'; action_id: string }>;
      };
      files: { /** Abre el selector de Meteor. Guarda el «ref» en un campo de tipo file. «max» va en bytes. */ pick(o?: { accept?: string | string[]; max?: number }): Promise<Archivo>; open(ref: string): Promise<Archivo & { blob: Blob; dataUrl: string | null }>;
        /** Para una lista: hasta 24, en el mismo orden. */ thumbs(refs: string[]): Promise<{ ref: string; dataUrl: string | null }[]>;
        pdf(name: ${documentos.map((d) => texto(d.name)).join(' | ') || 'string'}, content: Documento): Promise<Archivo>; download(ref: string): Promise<{ downloaded: true }> };
      links: { /** Solo a un sitio de «links». */ open(url: string): Promise<{ opened: true }> };
      screen: { share(screen: string): Promise<{ shared: true }> };
    };
  }
}
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const hayMapa = existsSync(new URL('meteor/mapa.json', RAIZ));
  mkdirSync(new URL('src/', RAIZ), { recursive: true });
  writeFileSync(new URL('src/meteor.d.ts', RAIZ), generar(leer(rutaDelManifiesto()), hayMapa ? leer('meteor/mapa.json') : null));
  console.log(`src/meteor.d.ts al día.${hayMapa ? '' : ' Sin meteor/mapa.json: guarda ahí lo que devuelve met_app_map si tu app lee colecciones.'}`);
}
