import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { crearKit } from '../herramientas/kit-de-prueba.js';
import { anotar, armar, filtrar, leer, leerClientes, porDia, resolver } from '../src/novedades.js';

const manifiesto = JSON.parse(readFileSync(new URL('../public/meteor.json', import.meta.url), 'utf8'));
const contacts = [{ id: 3, name: 'José Peña' }, { id: 4, name: '' }];
const conKit = (o = {}) => { globalThis.window = { meteor: crearKit({ manifiesto, datos: { contacts }, ...o }).meteor }; };
beforeEach(() => conKit());
const ver = async () => armar((await leer()).registros);

test('se anota, se ve de primera, y al resolverla cambia de estado sin tocar lo anotado', async () => {
  await anotar({ clase: 'entrega', texto: 'Cajas', pendiente: false });
  await anotar({ clase: 'visita', texto: '  Falta la lámpara ', pendiente: true, cliente: 3 });
  const [ultima, primera] = await ver();
  assert.deepEqual([ultima.texto, ultima.estado, ultima.cliente, primera.estado], ['Falta la lámpara', 'pendiente', 3, null]);
  // Dos personas la resuelven a la vez: se ve una sola vez.
  await Promise.all([resolver(ultima.id), resolver(ultima.id)]);
  assert.deepEqual((await ver()).map((n) => n.estado), ['resuelta', null]);
});

test('busca sin tildes, por texto o por cliente, y combina los filtros', async () => {
  await anotar({ clase: 'novedad', texto: 'Llegó mercancía', pendiente: true });
  await anotar({ clase: 'visita', texto: 'Medidas', pendiente: false, cliente: 3 });
  const nombres = await leerClientes();
  const con = async (f) => filtrar(await ver(), { nombres, ...f }).map((n) => n.texto);
  assert.deepEqual(await con({ busca: 'mercancia LLEGO' }), ['Llegó mercancía']);
  assert.deepEqual(await con({ busca: 'jose pena' }), ['Medidas']);
  assert.deepEqual(await con({ clase: 'visita', soloPendientes: true }), []);
  assert.equal(nombres?.get(4), 'Contacto n.º 4');
});

test('con más de una página sigue desde donde quedó, sin repetir', async () => {
  conKit({ datos: { records: { '': Array.from({ length: 250 }, (_, i) => ({ data: { clase: 'visita', texto: `${i}`, pendiente: false } })) } } });
  const a = await leer({ paginas: 2 });
  const b = await leer({ cursor: a.cursor });
  assert.deepEqual([a.registros.length, b.registros.length, b.cursor], [200, 50, undefined]);
  assert.equal(new Set([...a.registros, ...b.registros].map((r) => r.id)).size, 250);
});

test('un registro con otra forma no rompe la lista, y los días se dicen con palabras', () => {
  const r = (id, data, created_at) => ({ id, data, created_at });
  const ahora = new Date(2027, 0, 20, 12);
  const hace = (h) => new Date(ahora.getTime() - h * 3600e3).toISOString();
  const n = armar([r(3, null, hace(0)), r(2, { clase: 'visita', texto: 'a' }, hace(1)), r(1, { clase: 'visita', texto: 'b' }, hace(24)), r(4, { clase: 'otra', texto: 'c' }, hace(2))]);
  assert.deepEqual(porDia(n, ahora).map((d) => d.dia), ['Hoy', 'Ayer']);
});

test('quien no puede ver los clientes igual usa la app', async () => {
  conKit({ manifiesto: { ...manifiesto, permissions: manifiesto.permissions.filter((p) => p.operation !== 'contacts.list') } });
  assert.equal(await leerClientes(), null);
  await anotar({ clase: 'visita', texto: 'a', pendiente: false });
  assert.equal((await ver()).length, 1);
});
