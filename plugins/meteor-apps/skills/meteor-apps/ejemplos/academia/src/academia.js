/**
 * Lo que hace la academia con sus datos, sin pantalla: así se prueba con `node --test`.
 * Los tipos salen de meteor.json: `npm run tipos`.
 * @typedef {import('./meteor').Clase} Clase
 * @typedef {import('./meteor').Puesto} Puesto
 * @typedef {{ clases: Clase[], puestos: Puesto[], nombres: Map<number, string>, retratos: Map<number, number>, todosLosContactos: boolean }} Dia
 */
// Un registro puede ser de cualquiera de los tres tipos: aquí no se revisa cuál, lo dicen las funciones de abajo.
/** @type {(operation: string, input?: any) => Promise<any>} */
const call = (operation, input) => window.meteor.datos.call(/** @type {any} */ (operation), input);

export const SALONES = [{ id: 'clara', name: 'Salón Clara' }, { id: 'bravo', name: 'Salón Bravo' }, { id: 'cabina', name: 'Cabina' }, { id: 'ensamble', name: 'Ensamble' }];
export const HORARIO = { abre: 14 * 60, cierra: 21 * 60 };
const TOPE_DE_PAGINAS = 10;

/** Todas las páginas de una consulta, hasta un tope. `completo` dice si alcanzó. */
async function todas(operacion, input) {
  const filas = [];
  let cursor;
  for (let n = 0; n < TOPE_DE_PAGINAS; n += 1) {
    const r = await call(operacion, { ...input, limit: 100, starting_after: cursor });
    filas.push(...r.data);
    if (!r.has_more) return { filas, completo: true };
    cursor = r.next_cursor;
  }
  return { filas, completo: false };
}
const consulta = (type, where, order) => todas('records.query', { type, where: JSON.stringify(where), ...(order ? { order: JSON.stringify(order) } : {}) });

/** Un día, en la hora del aparato: de las 12 de la noche a las 12 de la noche. @param {string} dia AAAA-MM-DD */
export function bordes(dia) {
  const desde = new Date(`${dia}T00:00:00`);
  const hasta = new Date(desde);
  hasta.setDate(hasta.getDate() + 1);
  return { desde: desde.toISOString(), hasta: hasta.toISOString() };
}

/** Los contactos se leen una vez cada 5 minutos: son los mismos en cada toque, y pueden ser muchos. */
const CONTACTOS = { de: /** @type {any} */ (null), hasta: 0, leidos: /** @type {any} */ (null) };
function contactos() {
  if (CONTACTOS.de !== window.meteor || Date.now() > CONTACTOS.hasta) {
    const leidos = todas('contacts.list', {});
    Object.assign(CONTACTOS, { de: window.meteor, hasta: Date.now() + 5 * 6e4, leidos });
    leidos.catch(() => { CONTACTOS.hasta = 0; }); // si falló, la próxima vez se lee de nuevo
  }
  return CONTACTOS.leidos;
}

/** Las clases de un día, quién va a cada una y cómo se llama cada quien. @param {string} dia @returns {Promise<Dia>} */
export async function leerDia(dia) {
  const { desde, hasta } = bordes(dia);
  const [clases, puestos, gente, alumnos] = await Promise.all([
    consulta('clase', [['inicio', 'gte', desde], ['inicio', 'lt', hasta]], ['inicio', 'asc']),
    consulta('puesto', [['dia', 'eq', dia]]),
    contactos(),
    consulta('alumno', []),
  ]);
  return {
    clases: clases.filas.filter((c) => c.data.estado !== 'cancelada'), puestos: puestos.filas,
    todosLosContactos: gente.completo,
    nombres: new Map(gente.filas.map((c) => [c.id, c.name])), retratos: new Map(alumnos.filas.map((a) => [a.data.contacto, a.data.retrato])),
  };
}

/** Las clases del mismo salón que se cruzan con esas horas. @param {Clase[]} clases */
export const cruces = (clases, { salon, inicio, fin }) => clases.filter((c) => c.data.salon === salon && Date.parse(c.data.inicio) < Date.parse(fin) && Date.parse(c.data.fin) > Date.parse(inicio));

/**
 * Crea una clase sin que se cruce con otra del mismo salón. Mira antes, guarda y vuelve a mirar: si dos personas guardan a la
 * vez, la segunda lectura de al menos una ve a la otra, y quien ve un cruce retira la suya. Puede que se retiren las dos. Solo
 * quedarían las dos si alguien edita la que se está retirando en ese mismo segundo: entonces no se borra lo que esa persona guardó.
 * @returns {Promise<{ ok: true } | { ok: false, con: string }>} `con`: la clase con la que se cruza
 */
export async function crearClase({ dia, nombre, salon, inicio, fin, cupo, profesor }) {
  const { desde, hasta } = bordes(dia);
  const delDia = async () => (await consulta('clase', [['inicio', 'gte', desde], ['inicio', 'lt', hasta]])).filas;
  const vivas = (/** @type {Clase[]} */ cs) => cs.filter((c) => c.data.estado !== 'cancelada');
  const hay = await delDia();
  const antes = cruces(vivas(hay), { salon, inicio, fin })[0];
  if (antes) return { ok: false, con: antes.data.nombre };
  // Una cancelada conserva su clave: la nueva de esa misma hora lleva otra.
  const canceladas = hay.filter((c) => c.data.salon === salon && Date.parse(c.data.inicio) === Date.parse(inicio)).length;
  let id;
  try {
    ({ data: { id } } = await call('records.insert', { type: 'clase', key: `${salon}|${inicio}${canceladas ? `|${canceladas + 1}` : ''}`, data: { nombre, salon, inicio, fin, cupo, ...(profesor ? { profesor } : {}), estado: 'programada' } }));
  } catch (e) {
    if (e.code === 'key_taken') return { ok: false, con: 'otra clase que alguien acaba de guardar' };
    throw e;
  }
  const cruza = cruces(vivas(await delDia()), { salon, inicio, fin }).find((c) => c.id !== id);
  if (!cruza) return { ok: true };
  await call('records.delete', { id, version: 1 });
  return { ok: false, con: cruza.data.nombre };
}

const puestosDe = async (/** @type {number} */ clase) => /** @type {Puesto[]} */ ((await consulta('puesto', [['clase', 'eq', clase]])).filas);
/** La clase como está ahora, o nada si ya no se puede entrar a ella. @param {Clase} c */
const sigueEnPie = async (c) => /** @type {Clase[]} */ ((await consulta('clase', [['inicio', 'eq', c.data.inicio]])).filas).find((x) => x.id === c.id && x.data.estado !== 'cancelada');
/**
 * Guarda el puesto y vuelve a mirar: de dos puestos de la misma persona se queda el primero, y sin clase no queda ninguno.
 * @param {Clase} clase @param {string} key @param {Puesto['data']} data @returns {Promise<'ok' | 'ya_esta' | 'sin_clase'>}
 */
async function guardarPuesto(clase, key, data) {
  const { data: { id } } = await call('records.insert', { type: 'puesto', key, data });
  const [ahora, enPie] = await Promise.all([puestosDe(clase.id), sigueEnPie(clase)]);
  const repetido = ahora.some((p) => p.data.contacto === data.contacto && p.id < id);
  if (!repetido && enPie) return 'ok';
  await call('records.delete', { id, version: 1 });
  return enPie ? 'ya_esta' : 'sin_clase';
}
const claseBorrada = (/** @type {any} */ e) => e.problems?.some((/** @type {any} */ x) => x.field === 'clase');

/**
 * Ocupa un cupo. Cada puesto es una clave, `clase|número`: con un cupo y cinco personas a la vez, gana una.
 *
 * La clave no evita que a la MISMA persona la inscriban dos veces a la vez en números distintos, ni que borren la clase
 * mientras tanto. De eso se encarga `guardarPuesto`.
 * @param {Clase} clase @param {number} contacto @param {Puesto[]} puestos los que ya se leyeron
 * @returns {Promise<'ok' | 'lleno' | 'ya_esta' | 'sin_clase'>}
 */
export async function ocuparPuesto(clase, contacto, puestos) {
  if (puestos.some((p) => p.data.clase === clase.id && p.data.contacto === contacto)) return 'ya_esta';
  const tomados = new Set(puestos.filter((p) => p.data.clase === clase.id).map((p) => p.key));
  for (let n = 1; n <= clase.data.cupo; n += 1) {
    const key = `${clase.id}|${n}`;
    if (tomados.has(key)) continue;
    try {
      return await guardarPuesto(clase, key, { clase: clase.id, contacto, dia: diaDe(clase.data.inicio), asistencia: 'sin_confirmar' });
    } catch (e) {
      if (claseBorrada(e)) return 'sin_clase';
      if (e.code !== 'key_taken') throw e; // otra persona tomó ese número: prueba el siguiente
    }
  }
  return 'lleno';
}
export function diaDe(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const cambiar = (r, cambios) => call('records.update', { id: r.id, version: r.version, data: Object.fromEntries(Object.entries({ ...r.data, ...cambios }).filter(([, v]) => v !== undefined && v !== null)) });

/** @param {Puesto} p @param {'llego' | 'falto' | 'viene' | 'sin_confirmar'} asistencia */
export const marcar = (p, asistencia) => cambiar(p, { asistencia });
/** Marca a los que faltaban, de a uno: si otra persona ya cambió o quitó a alguien, ese queda como lo dejó y los demás siguen. @param {Puesto[]} puestos */
export async function llegaronTodos(puestos) {
  let marcados = 0;
  for (const p of puestos.filter((x) => x.data.asistencia !== 'llego').slice(0, 25)) {
    try {
      await marcar(p, 'llego');
      marcados += 1;
    } catch (e) {
      if (e.code !== 'version_conflict' && e.code !== 'not_found') throw e;
    }
  }
  return marcados;
}
/** Quita a alguien, y devuelve cómo deshacerlo. @param {Clase} clase @param {Puesto} p */
export async function quitarPuesto(clase, p) {
  await call('records.delete', { id: p.id, version: p.version });
  // Se guarda de nuevo, con su misma clave: si alguien tomó ese puesto mientras tanto, `key_taken`. Si ya lo inscribieron otra vez, queda ese.
  return async () => {
    const r = await guardarPuesto(clase, String(p.key), p.data).catch((e) => { if (claseBorrada(e)) return 'sin_clase'; throw e; });
    return r === 'sin_clase' ? { problem: 'Esa clase ya no está.' } : undefined;
  };
}
/**
 * Solo una clase sin nadie: con alumnos se cancela, y eso lo aprueba alguien. Primero se cierra, después se mira quién hay y
 * recién ahí se borra: quien se esté inscribiendo ve la clase cerrada y se retira, o aquí se ve su puesto y la clase vuelve a abrir.
 * Si algo falla con la clase cerrada, se vuelve a abrir antes de decirlo: cerrada no se ve en la pantalla, y nadie podría arreglarla.
 * @param {Clase} c @returns {Promise<null | (() => Promise<any>)>} cómo deshacerlo, o `null` si tiene alumnos y no se borró
 */
export async function borrarClase(c) {
  if ((await puestosDe(c.id)).length > 0) return null;
  const { data: { version } } = await cambiar(c, { estado: 'cancelada' });
  const abrirla = () => call('records.update', { id: c.id, version, data: c.data });
  try {
    if ((await puestosDe(c.id)).length > 0) {
      await abrirla();
      return null;
    }
    await call('records.delete', { id: c.id, version });
  } catch (e) {
    await abrirla().catch(() => {}); // si tampoco se pudo, vale el primer error
    throw e;
  }
  return () => call('records.insert', { type: 'clase', key: c.key, data: c.data });
}

/**
 * Pide permiso para cancelar. Pedirlo dos veces no manda dos solicitudes: la llave es la misma. Lleva cuántos alumnos hay porque la
 * solicitud lo dice: si cambió, es otra solicitud, y con la llave vieja Meteor respondería `idempotency_key_reused`.
 * @param {Clase} c @param {number} alumnos */
export async function pedirCancelar(c, alumnos) {
  const n = (c.data.solicitudes ?? 0) + 1;
  const r = await window.meteor.actions.run('cancelar-clase', { salon: c.data.salon, hora: c.data.inicio, alumnos }, { idempotencyKey: `cancelar-${c.id}-${n}-${alumnos}` });
  if (r.status !== 'ok') return 'en_camino'; // sigue corriendo: al volver a tocar, la misma llave trae la respuesta
  await cambiar(c, { estado: 'por_aprobar', solicitud: r.output.request_id, solicitudes: n });
  return 'pedida';
}
/** Mira si ya respondieron. Aprobar no cancela nada por sí solo: lo hace la app aquí, al leer la respuesta. @param {Clase} c */
export async function revisarCancelacion(c) {
  const r = await window.meteor.actions.run('ver-aprobacion', { request_id: String(c.data.solicitud) });
  const respuesta = r.status === 'ok' ? r.output.status : 'pending';
  if (respuesta === 'approved') await cambiar(c, { estado: 'cancelada' });
  if (respuesta === 'rejected' || respuesta === 'expired') await cambiar(c, { estado: 'programada', solicitud: undefined });
  return respuesta;
}

/**
 * Distingue un intento de otro. Nace al abrir la ventana y se conserva al reintentar, así tocar dos veces no hace dos cosas; pero la
 * misma cosa se puede volver a pedir después. Sin él, apartar otra vez una hora que se canceló respondería lo de la primera vez, sin apartarla.
 */
export const nuevoIntento = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Avisa en la campana y el celular del equipo. `false`: sigue en camino, todavía no se sabe. @param {Clase} c @param {number} minutos @param {string} intento */
export const avisarTarde = async (c, minutos, intento) => (await window.meteor.actions.run('profe-tarde', { salon: c.data.salon, hora: c.data.inicio, minutos }, { idempotencyKey: `tarde-${c.id}-${minutos}-${intento}` })).status === 'ok';

/** Las horas libres de la agenda de Meteor. `null`: Meteor sigue buscando, que no es lo mismo que no haber. @param {string} dia @returns {Promise<{ starts_at: string, ends_at: string }[] | null>} */
export async function horasLibres(dia) {
  const r = await window.meteor.actions.run('horas-libres', { from: dia });
  return r.status === 'ok' ? r.output.slots : null;
}
/** Aparta la clase de prueba en la agenda. Meteor vuelve a mirar la hora antes de guardarla: si se ocupó, `slot_unavailable`. `false`: sigue en camino, todavía no se sabe. @param {number} contacto @param {string} inicio @param {string} intento */
export const apartarPrueba = async (contacto, inicio, intento) => (await window.meteor.actions.run('clase-de-prueba', { contact_id: contacto, starts_at: inicio }, { idempotencyKey: `prueba-${contacto}-${Date.parse(inicio)}-${intento}` })).status === 'ok';

/** Sube la foto del material y la guarda en la clase. @param {Clase} c */
export async function ponerMaterial(c) {
  const { ref } = await window.meteor.files.pick({ accept: ['image/*'], max: 10 * 1024 * 1024 });
  await cambiar(c, { material: ref });
}
export const verMaterial = async (/** @type {Clase} */ c) => (await window.meteor.files.open(String(c.data.material))).dataUrl;

/** @param {number} contacto @param {number} retrato */
export async function ponerRetrato(contacto, retrato) {
  const { filas: [ya] } = await consulta('alumno', [['contacto', 'eq', contacto]]);
  if (ya) return cambiar(ya, { retrato });
  return call('records.insert', { type: 'alumno', key: String(contacto), data: { contacto, retrato } });
}

const SEMANAS = 12;
/** Cómo viene cada alumno: una cifra por semana, de 0 a 1, de la más vieja a la de hoy. @param {string} hoy AAAA-MM-DD */
export async function ritmos(hoy) {
  const fin = new Date(`${hoy}T00:00:00`);
  const desde = new Date(fin);
  desde.setDate(desde.getDate() - SEMANAS * 7 + 1);
  const { filas, completo } = await consulta('puesto', [['dia', 'gte', diaDe(desde)], ['dia', 'lte', hoy], ['asistencia', 'eq', 'llego']]);
  const de = new Map();
  for (const p of filas) {
    const semana = SEMANAS - 1 - Math.floor(Math.round((fin.getTime() - Date.parse(`${p.data.dia}T00:00:00`)) / 864e5) / 7);
    const suyas = de.get(p.data.contacto) ?? Array(SEMANAS).fill(0);
    suyas[semana] += 1;
    de.set(p.data.contacto, suyas);
  }
  const alumnos = [...de].map(([contacto, veces]) => {
    const mayor = Math.max(...veces);
    const ultima = veces.findLastIndex(Boolean);
    return { contacto, semanas: veces.map((v) => (v ? 0.35 + 0.65 * (v / mayor) : 0)), total: veces.reduce((a, b) => a + b, 0), sinVenir: SEMANAS - 1 - ultima };
  });
  return { alumnos, completo };
}
