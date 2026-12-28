import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { crearKit } from '../herramientas/kit-de-prueba.js';
import { anotar, leerValor, pendientes, resumen, revisar } from '../src/gastos.js';

const manifiesto = JSON.parse(readFileSync(new URL('../public/meteor.json', import.meta.url), 'utf8'));
beforeEach(() => {
  globalThis.window = { meteor: crearKit({ manifiesto }).meteor };
});
const TAXI = { concepto: 'Taxi al cliente', valor: 18000, categoria: 'transporte', fecha: '2027-01-20' };

test('el resumen suma por categoría y solo lo pendiente', async () => {
  await anotar(TAXI);
  await anotar({ ...TAXI, valor: 12000 });
  await anotar({ ...TAXI, valor: 5000, categoria: 'comida' });
  assert.deepEqual(await resumen(), { total: 35000, porCategoria: [{ categoria: 'transporte', valor: 30000, cuantos: 2 }, { categoria: 'comida', valor: 5000, cuantos: 1 }] });
  const { data } = await pendientes();
  await revisar(data.find((g) => g.data.valor === 12000));
  assert.equal((await resumen()).total, 23000);
});

test('dos personas revisan el mismo gasto: la segunda recibe version_conflict', async () => {
  await anotar(TAXI);
  const { data: [g] } = await pendientes();
  await revisar(g);
  await assert.rejects(revisar(g), { code: 'version_conflict' });
});

test('el valor se lee como lo escribe la gente, y lo dudoso no se adivina', () => {
  assert.deepEqual(['12500', '12.500', '12,500', ' 1.250.000 '].map(leerValor), [12500, 12500, 12500, 1250000]);
  assert.deepEqual(['', '0', '-5', '12.5', '1.2500', '0.500', '1.250,000', '1,250.000', 'doce'].map(leerValor), Array(9).fill(null));
});
