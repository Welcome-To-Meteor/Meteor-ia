import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { crearKit } from '../herramientas/kit-de-prueba.js';
import * as academia from '../src/academia.js';
import * as a from '../src/para-alumnos.js';

const manifiesto = JSON.parse(readFileSync(new URL('../public/meteor.json', import.meta.url), 'utf8'));
const contacts = [1, 2, 3].map((id) => ({ id, name: `Persona ${id}`, tags: [] }));
const DIA = '2027-01-20';
const h = (n) => new Date(`${DIA}T${n}:00:00`).toISOString();
const abrir = (o = {}) => { const { datos, ...mas } = o; const k = crearKit({ manifiesto, datos: { contacts, ...datos }, ...mas }); globalThis.window = { meteor: k.meteor }; return k; };
const SALON = (s) => `Salón ${s}`;
const alDia = async ({ existe = () => true, ahora = h(10) } = {}) => a.porMostrar(await academia.leerDia(DIA), await a.loQueVen(academia.bordes(DIA)), SALON, existe, Date.parse(ahora));

test('el equipo le muestra a cada alumno su clase, con lo justo; lo que cambia se corrige y lo que se quita se dice', async () => {
  abrir();
  assert.equal(await a.esAlumno(), false);
  await academia.crearClase({ dia: DIA, nombre: 'Piano II', salon: 'clara', inicio: h(16), fin: h(17), cupo: 3, profesor: 'Tomás' });
  let d = await academia.leerDia(DIA);
  for (const c of [1, 2]) await academia.ocuparPuesto(d.clases[0], c, []);
  let faltan = await alDia();
  assert.deepEqual(await alDia({ ahora: h(18) }), [], 'lo que ya terminó no se muestra');
  assert.deepEqual((await alDia({ existe: (c) => c !== 2 })).map((o) => o.for_contact), [1], 'un contacto que ya no está no queda pendiente para siempre');
  assert.deepEqual(faltan.sort((x, y) => x.for_contact - y.for_contact).map((o) => [o.op, o.for_contact, Object.keys(o.data).sort().join()]), [1, 2].map((c) => ['insert', c, 'clase,estado,fin,inicio,nombre,salon']));
  assert.equal(await a.mostrarles(faltan), 0);
  assert.deepEqual(await alDia(), [], 'mostrarlo dos veces no hace nada');
  d = await academia.leerDia(DIA);
  await academia.quitarPuesto(d.clases[0], d.puestos.find((p) => p.data.contacto === 2));
  faltan = await alDia();
  assert.deepEqual(faltan.map((o) => [o.op, o.data.estado]), [['update', 'cancelada']]);
  await a.mostrarles(faltan);
  assert.deepEqual(await alDia(), []);
  // Vuelve a entrar: se le quita el «cancelada», sin duplicarla.
  d = await academia.leerDia(DIA);
  await academia.ocuparPuesto(d.clases[0], 2, d.puestos);
  await a.mostrarles(await alDia());
  assert.deepEqual((await a.loQueVen(academia.bordes(DIA))).map((v) => v.data.estado), ['programada', 'programada']);
});

test('un contacto que ya no está no frena a los demás', async () => {
  abrir();
  const de = (c) => ({ op: 'insert', type: 'mi_clase', key: '1', for_contact: c, data: { nombre: 'X', inicio: h(16), fin: h(17), estado: 'programada' } });
  assert.equal(await a.mostrarles([de(1), de(99), de(2)]), 1);
  assert.equal((await a.loQueVen(academia.bordes(DIA))).length, 2);
});

test('el alumno ve solo lo suyo, dice si viene, pide una clase y no puede nada más', async () => {
  const mia = (para, key) => ({ key, for_contact: para, data: { nombre: `De ${para}`, inicio: h(16), fin: h(17), estado: 'programada' } });
  abrir({ escenario: 'cliente', ahora: () => Date.parse(h(10)), datos: { cliente: 1, records: { mi_clase: [mia(1, '1'), mia(2, '1')], pedido: [{ for_contact: 2, data: { que: 'de otro' } }], plan: [{ data: { nombre: 'x', valor: 1 } }] } } });
  assert.equal(await a.esAlumno(), true);
  const [c, otra] = await a.misClases(Date.parse(h(10)));
  assert.deepEqual([c.data.nombre, otra, 'for_contact' in c], ['De 1', undefined, false]);
  assert.deepEqual([(await a.misClases(Date.parse(h(16)) + 6e4)).length, (await a.misClases(Date.parse(h(17)))).length], [1, 0], 'en curso sale; terminada, no');
  await a.responder(c, 'no_puedo');
  const [d] = await a.misClases(Date.parse(h(10)));
  assert.deepEqual([d.data.respuesta, d.data.nombre], ['no_puedo', 'De 1']);
  await a.pedir({ que: 'Reponer', dia: '' });
  assert.deepEqual((await a.misPedidos()).map((p) => p.data.que), ['Reponer']);
  const call = window.meteor.datos.call;
  const code = (p) => p.then(() => 'pasó', (e) => e.code);
  for (const data of [{ estado: 'cancelada' }, { inicio: h(18) }]) assert.equal(await code(call('records.update', { id: d.id, version: d.version, data })), 'data_invalid');
  assert.equal(await code(call('records.update', { id: d.id + 1, version: 1, data: { respuesta: 'voy' } })), 'not_found');
  for (const [op, input] of [['contacts.list', {}], ['records.query', { type: 'clase' }], ['records.query', { type: 'puesto' }], ['records.delete', { id: d.id, version: d.version }]]) assert.equal(await code(call(op, input)), 'operation_not_granted', op);
});

test('un pedido nuevo le sale al equipo, y al responderlo deja de salir', async () => {
  abrir({ datos: { records: { pedido: [{ for_contact: 1, data: { que: 'uno' } }, { for_contact: 2, data: { que: 'dos', estado: 'listo' } }] } } });
  const [p, mas] = await a.pedidosNuevos();
  assert.deepEqual([p.data.que, p.for_contact, mas], ['uno', 1, undefined]);
  await a.cerrarPedido(p, 'no_hay');
  assert.deepEqual(await a.pedidosNuevos(), []);
});
