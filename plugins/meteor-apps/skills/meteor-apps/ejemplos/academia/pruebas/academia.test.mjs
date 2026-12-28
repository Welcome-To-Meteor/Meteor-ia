import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { crearKit } from '../herramientas/kit-de-prueba.js';
import * as a from '../src/academia.js';

const manifiesto = JSON.parse(readFileSync(new URL('../public/meteor.json', import.meta.url), 'utf8'));
const contacts = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, name: `Persona ${i + 1}`, tags: [] }));
const abrir = (mas = {}) => {
  const kit = crearKit({ manifiesto, datos: { contacts, ...mas } });
  globalThis.window = { meteor: kit.meteor };
  return kit;
};
beforeEach(() => void abrir());

const DIA = '2027-01-20';
const a_las = (h, m = 0) => new Date(`${DIA}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`).toISOString();
const PIANO = { dia: DIA, nombre: 'Piano II', salon: 'clara', inicio: a_las(16), fin: a_las(17), cupo: 2, profesor: 'Tomás' };
const conPiano = async () => {
  assert.deepEqual(await a.crearClase(PIANO), { ok: true });
  return (await a.leerDia(DIA)).clases[0];
};

test('dos clases del mismo salón no se cruzan, aunque empiecen a otra hora; seguidas o en otro salón, sí caben', async () => {
  await conPiano();
  assert.deepEqual(await a.crearClase({ ...PIANO, nombre: 'Jazz', inicio: a_las(16, 30), fin: a_las(17, 30) }), { ok: false, con: 'Piano II' });
  assert.equal((await a.crearClase({ ...PIANO, nombre: 'Jazz', inicio: a_las(17), fin: a_las(18) })).ok, true);
  assert.equal((await a.crearClase({ ...PIANO, salon: 'bravo' })).ok, true);
});

test('dos personas guardan a la vez clases que se cruzan: nunca quedan las dos', async () => {
  await Promise.all([a.crearClase(PIANO), a.crearClase({ ...PIANO, nombre: 'Jazz', inicio: a_las(16, 30), fin: a_las(17, 30) })]);
  assert.ok((await a.leerDia(DIA)).clases.length <= 1);
});

test('con 2 cupos y cinco personas a la vez, entran 2; quitar a alguien libera el cupo, y se puede deshacer', async () => {
  const clase = await conPiano();
  const r = await Promise.all([1, 2, 3, 4, 5].map((c) => a.ocuparPuesto(clase, c, [])));
  assert.deepEqual([r.filter((x) => x === 'ok').length, r.filter((x) => x === 'lleno').length], [2, 3]);
  let { puestos } = await a.leerDia(DIA);
  assert.equal(await a.ocuparPuesto(clase, puestos[0].data.contacto, puestos), 'ya_esta');
  const deshacer = await a.quitarPuesto(clase, puestos[0]);
  assert.equal((await a.leerDia(DIA)).puestos.length, 1);
  assert.equal(await deshacer(), undefined);
  ({ puestos } = await a.leerDia(DIA));
  assert.equal(puestos.length, 2);
});

test('dos personas inscriben al mismo alumno a la vez: queda un solo cupo ocupado', async () => {
  const clase = await conPiano();
  const r = await Promise.all([a.ocuparPuesto(clase, 3, []), a.ocuparPuesto(clase, 3, [])]);
  assert.deepEqual(r.sort(), ['ok', 'ya_esta']);
  assert.deepEqual((await a.leerDia(DIA)).puestos.map((p) => p.data.contacto), [3]);
});

test('inscribir y borrar la clase a la vez: nunca queda un puesto sin su clase', async () => {
  for (const alReves of [false, true]) {
    abrir();
    const clase = await conPiano();
    const pasos = [() => a.ocuparPuesto(clase, 3, []), () => a.borrarClase(clase)];
    await Promise.all((alReves ? pasos.reverse() : pasos).map((f) => f()));
    const { clases, puestos } = await a.leerDia(DIA);
    assert.ok(puestos.every((p) => clases.some((c) => c.id === p.data.clase)), JSON.stringify({ alReves, clases: clases.length, puestos: puestos.length }));
  }
  abrir();
  const clase = await conPiano();
  await a.borrarClase(clase);
  assert.equal(await a.ocuparPuesto(clase, 3, []), 'sin_clase');
  assert.equal((await a.leerDia(DIA)).puestos.length, 0);
});

test('lo que sigue en camino no se cuenta como hecho, ni como que no hay horas', async () => {
  const clase = await conPiano();
  const { meteor } = window;
  globalThis.window = { meteor: { ...meteor, actions: { ...meteor.actions, run: async () => ({ status: 'running', action_id: 'x' }) } } };
  assert.deepEqual([await a.avisarTarde(clase, 5, 'uno'), await a.apartarPrueba(1, a_las(9), 'uno'), await a.horasLibres(DIA)], [false, false, null]);
});

test('pedir cancelar otra vez con más alumnos es otra solicitud, no un error', async () => {
  const clase = await conPiano();
  assert.equal(await a.pedirCancelar(clase, 1), 'pedida');
  await assert.rejects(a.pedirCancelar(clase, 2), (e) => e.code === 'version_conflict'); // la clase ya cambió; la llave no estorba
});

test('tomar lista: uno que otra persona ya cambió queda como estaba, y los demás se marcan', async () => {
  const clase = await conPiano();
  await a.ocuparPuesto(clase, 1, []);
  await a.ocuparPuesto(clase, 2, []);
  const { puestos } = await a.leerDia(DIA);
  await a.marcar(puestos[0], 'falto');
  assert.equal(await a.llegaronTodos(puestos), 1);
  assert.deepEqual((await a.leerDia(DIA)).puestos.map((p) => p.data.asistencia).sort(), ['falto', 'llego']);
});

test('cancelar pide aprobación, y la clase solo se cancela cuando la aprueban', async () => {
  abrir({ actions: { 'ver-aprobacion': { status: 'pending' } } });
  let clase = await conPiano();
  assert.equal(await a.pedirCancelar(clase, 0), 'pedida');
  [clase] = (await a.leerDia(DIA)).clases;
  assert.equal(clase.data.estado, 'por_aprobar');
  assert.equal(await a.revisarCancelacion(clase), 'pending');
  assert.equal((await a.leerDia(DIA)).clases.length, 1);
});

test('aprobada, deja de verse y su hora queda libre; rechazada, sigue y se puede volver a pedir', async () => {
  for (const [status, quedan] of [['approved', 0], ['rejected', 1]]) {
    const kit = abrir({ actions: { 'ver-aprobacion': { status } } });
    await a.pedirCancelar(await conPiano(), 0);
    await a.revisarCancelacion((await a.leerDia(DIA)).clases[0]);
    const { clases } = await a.leerDia(DIA);
    assert.equal(clases.length, quedan, status);
    if (status === 'approved') assert.equal((await a.crearClase(PIANO)).ok, true);
    else assert.equal(await a.pedirCancelar(clases[0], 0), 'pedida');
    assert.ok(kit.llamadas.some((l) => l.nombre === 'actions.run cancelar-clase'));
  }
});

test('una clase con alumnos no se borra; vacía sí, y se deshace', async () => {
  const clase = await conPiano();
  await a.ocuparPuesto(clase, 1, []);
  const { puestos } = await a.leerDia(DIA);
  assert.equal(await a.borrarClase(clase), null, 'aunque la pantalla no lo haya leído todavía');
  await a.quitarPuesto(clase, puestos[0]);
  await (await a.borrarClase((await a.leerDia(DIA)).clases[0]))();
  assert.equal((await a.leerDia(DIA)).clases.length, 1);
});

test('avisar, agendar la prueba, el material y el retrato', async () => {
  const clase = await conPiano();
  assert.equal(await a.avisarTarde(clase, 15, a.nuevoIntento()), true);
  const [libre] = await a.horasLibres(DIA);
  assert.equal(await a.apartarPrueba(1, libre.starts_at, a.nuevoIntento()), true);
  await a.ponerMaterial(clase);
  assert.match(await a.verMaterial((await a.leerDia(DIA)).clases[0]), /^data:image/);
  await a.ponerRetrato(3, 40);
  await a.ponerRetrato(3, 41);
  assert.equal((await a.leerDia(DIA)).retratos.get(3), 41);
});

test('la misma hora se puede volver a apartar después; tocar dos veces en la misma ventana aparta una', async () => {
  const kit = abrir();
  const ids = [];
  const { run } = kit.meteor.actions;
  globalThis.window = { meteor: { ...kit.meteor, actions: { ...kit.meteor.actions, run: async (...x) => { const r = await run(...x); ids.push(r.action_id); return r; } } } };
  const [libre] = await a.horasLibres(DIA);
  ids.length = 0;
  for (const intento of ['ventana-1', 'ventana-1', 'ventana-2']) await a.apartarPrueba(1, libre.starts_at, intento).catch((e) => ids.push(e.code));
  assert.equal(ids[0], ids[1]);
  assert.notEqual(ids[1], ids[2]);
  assert.notEqual(a.nuevoIntento(), a.nuevoIntento());
});

test('deshacer «Quitar» no deja al mismo alumno con dos cupos, ni lo mete en una clase que ya no está', async () => {
  const clase = await conPiano();
  await a.ocuparPuesto(clase, 1, []);
  await a.ocuparPuesto(clase, 2, []);
  const [uno, dos] = (await a.leerDia(DIA)).puestos.sort((x, y) => x.key.localeCompare(y.key));
  await a.quitarPuesto(clase, uno);
  const deshacer = await a.quitarPuesto(clase, dos);
  assert.equal(await a.ocuparPuesto(clase, dos.data.contacto, []), 'ok'); // otra persona lo inscribe de nuevo, en el cupo 1
  assert.equal(await deshacer(), undefined);
  let { puestos } = await a.leerDia(DIA);
  assert.deepEqual(puestos.map((p) => p.data.contacto), [dos.data.contacto]);
  const otraVez = await a.quitarPuesto(clase, puestos[0]);
  await a.borrarClase(clase);
  assert.ok((await otraVez()).problem);
  ({ puestos } = await a.leerDia(DIA));
  assert.equal(puestos.length, 0);
});

test('si se cae la red al borrar una clase, la clase sigue a la vista', async () => {
  const clase = await conPiano();
  const { meteor } = window;
  let cerrada = false;
  const consultar = meteor.datos.call;
  globalThis.window = { meteor: { ...meteor, datos: { ...meteor.datos, call: async (op, x) => {
    if (cerrada && op === 'records.query') throw Object.assign(new Error('sin red'), { code: 'network_error' });
    const r = await consultar(op, x);
    if (op === 'records.update') cerrada = x.data.estado === 'cancelada';
    return r;
  } } } };
  await assert.rejects(a.borrarClase(clase), (e) => e.code === 'network_error');
  globalThis.window = { meteor };
  assert.equal((await a.leerDia(DIA)).clases.length, 1);
});

test('tomar lista sigue aunque a uno ya lo hayan quitado', async () => {
  const clase = await conPiano();
  await a.ocuparPuesto(clase, 1, []);
  await a.ocuparPuesto(clase, 2, []);
  const { puestos } = await a.leerDia(DIA);
  await a.quitarPuesto(clase, puestos[0]);
  assert.equal(await a.llegaronTodos(puestos), 1);
});

test('el ritmo cuenta solo a quien llegó, y dice hace cuánto no viene', async () => {
  const fila = (contacto, dia, asistencia = 'llego') => ({ key: `${contacto}|${dia}|${asistencia}`, data: { clase: 1, contacto, dia, asistencia } });
  abrir({ records: { puesto: [fila(1, DIA), fila(1, '2027-01-13'), fila(2, '2026-12-30'), fila(3, DIA, 'falto')] } });
  const { alumnos } = await a.ritmos(DIA);
  assert.deepEqual(alumnos.map((x) => [x.contacto, x.total, x.sinVenir]).sort(), [[1, 2, 0], [2, 1, 3]]);
});
