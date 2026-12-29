import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { crearKit } from '../herramientas/kit-de-prueba.js';
import * as a from '../src/precios-datos.js';
import ejemplos from './ejemplos.mjs';

const manifiesto = JSON.parse(readFileSync(new URL('../public/meteor.json', import.meta.url), 'utf8'));
beforeEach(() => { globalThis.window = { meteor: crearKit({ manifiesto, datos: { contacts: [] } }).meteor }; });

test('un precio se guarda, se cambia, se borra y se devuelve', async () => {
  await a.guardarPlan({ nombre: 'Mensualidad', valor: 180000, detalle: 'Cuatro clases' });
  let [p] = await a.leerPlanes();
  await a.guardarPlan({ nombre: 'Mensualidad', valor: 190000, detalle: '' }, p);
  [p] = await a.leerPlanes();
  assert.equal(p.data.valor, 190000);
  const deshacer = await a.borrarPlan(p);
  assert.deepEqual(await a.leerPlanes(), []);
  await deshacer();
  assert.equal((await a.leerPlanes())[0].data.nombre, 'Mensualidad');
});

test('el valor se escribe como la gente lo escribe, y uno raro no se guarda como cero', () => {
  for (const [t, v] of [['180000', 180000], ['180.000', 180000], ['$ 1.200.000', 1200000], ['0', 0]]) assert.equal(a.valorDe(t), v, t);
  for (const t of ['', 'gratis', '180,5', '18.00', '-5', '1.2.3']) assert.equal(a.valorDe(t), null, t);
});

test('lo que ofrece para la página pública no trae a nadie: ni al profesor, ni a un alumno, ni el material', () => {
  const { clase, plan, puesto, alumno } = manifiesto.data.types;
  assert.deepEqual([clase.public, plan.public], [
    { title: 'nombre', date: 'inicio', show: ['cupo'], only: { estado: ['programada'] } }, { title: 'nombre', price: 'valor', currency: 'COP', text: 'detalle' }]);
  assert.deepEqual([puesto.public, alumno.public, manifiesto.data.types.mi_clase.public, manifiesto.data.types.pedido.public], [undefined, undefined, undefined, undefined]);
  assert.equal(ejemplos(Date.now()).records.plan.length, 3);
});
