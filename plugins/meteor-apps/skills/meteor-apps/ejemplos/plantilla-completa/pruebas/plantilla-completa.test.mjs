import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { crearKit } from '../herramientas/kit-de-prueba.js';
import { confirmar, listar, reservar } from '../src/reservas.js';

const manifiesto = JSON.parse(readFileSync(new URL('../public/meteor.json', import.meta.url), 'utf8'));
beforeEach(() => {
  globalThis.window = { meteor: crearKit({ manifiesto }).meteor };
});
const EN = '2027-01-20T15:00:00.000Z';

test('cinco personas piden la misma silla a la misma hora: gana una', async () => {
  const r = await Promise.all([1, 2, 3, 4, 5].map(() => reservar({ silla: 'A1', inicio: EN })));
  assert.equal(r.filter(Boolean).length, 1);
});

test('confirmar cambia el estado y corre el flujo; con la versión vieja no', async () => {
  await reservar({ silla: 'A1', inicio: EN });
  const { data: [r] } = await listar({ desde: EN, estado: 'pendiente' });
  assert.equal((await confirmar(r)).status, 'ok');
  assert.equal((await listar({ desde: EN, estado: 'pendiente' })).data.length, 0);
  await assert.rejects(confirmar(r), { code: 'version_conflict' });
});
