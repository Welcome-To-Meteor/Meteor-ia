import { useState } from 'react';
import * as academia from './academia.js';
import { Hoja } from './hojas.jsx';
import { Badge, Banner, Button, dayOf, EmptyState, errorText, formatDate, Load, Loading, useAction, useLoad, useMeteor } from './kit/kit.jsx';
import { CommandPalette, Icon, useMedia, useNow } from './kit/vivo.jsx';
import { marca } from './marca/marca.js'; // sale de marca.json
import { MisClases } from './mis-clases.jsx';
import * as alumnos from './para-alumnos.js';
import { Precios } from './precios.jsx';
import { clock, Day, EventDetail, Headline, minutesOf, NeedCard, NeedsBar, PeopleList, PulsoFrame, TONES } from './pulso/pulso.jsx';

/** @typedef {import('./pulso/pulso.jsx').DayEvent} DayEvent @typedef {import('./pulso/pulso.jsx').Need} Need @typedef {import('./pulso/pulso.jsx').Presence} Presence */
/** @type {Record<string, Presence>} */
const ESTADO = { llego: 'here', viene: 'coming', sin_confirmar: 'unsure', falto: 'absent' };
const MEDIO_DIA = 720;
const otroDia = (/** @type {string} */ dia, /** @type {number} */ n) => { const d = new Date(`${dia}T12:00:00`); d.setDate(d.getDate() + n); return dayOf(d); };

export function App() {
  const fase = useMeteor();
  if (fase === 'cargando') return <main className="k-page"><Loading /></main>;
  if (fase === 'sin-conexion') return <main className="k-page"><Banner tone="danger">No pudimos conectar con Meteor. Cierra la app y ábrela de nuevo desde Meteor.</Banner></main>;
  return <SegunQuien />;
}

/** Un alumno ve lo suyo; el equipo, la academia. No es la seguridad: a un alumno Meteor no le entrega lo demás aunque la app lo pida. */
function SegunQuien() {
  const alumno = useLoad(alumnos.esAlumno, []);
  return <Load from={alumno} isEmpty={() => false}>{(si) => (si ? <MisClases /> : <Academia />)}</Load>;
}

function Academia() {
  const reloj = useNow();
  const hoy = dayOf(reloj);
  const [seccion, setSeccion] = useState('dia');
  const [dia, setDia] = useState(hoy);
  const datos = useLoad(async () => {
    const [d, vistas, pedidos] = await Promise.all([academia.leerDia(dia), alumnos.loQueVen(academia.bordes(dia)), alumnos.pedidosNuevos()]);
    // Lo que respondió cada alumno manda sobre «sin confirmar»; la lista que tomó el equipo manda sobre todo.
    const dijo = new Map(vistas.map((v) => [`${v.key}|${v.for_contact}`, v.data.respuesta]));
    const puestos = d.puestos.map((p) => (p.data.asistencia === 'sin_confirmar' || p.data.asistencia === 'viene' ? { ...p, dijo: dijo.get(`${p.data.clase}|${p.data.contacto}`) } : p));
    return { ...d, puestos, pedidos, mostrar: alumnos.porMostrar(d, vistas, (id) => academia.SALONES.find((s) => s.id === id)?.name ?? id, (c) => !d.todosLosContactos || d.nombres.has(c)) };
  }, [dia]);
  const [abierta, setAbierta] = useState(/** @type {string | number | null} */ (null));
  const [decide, setDecide] = useState(/** @type {string | number | null} */ (null));
  const [senala, setSenala] = useState(/** @type {string | number | null} */ (null));
  /** La ventana que está abierta: qué es y, si hace falta, de qué clase. */
  const [hoja, ponerHoja] = useState(/** @type {{ que: 'nueva' | 'prueba' | 'cupo' | 'clase' | 'alumno', clase?: number, contacto?: number } | null} */ (null));
  const ancho = useMedia('(min-width: 820px)');
  // En el celular la clase abierta ya es una hoja: se cierra, para no poner una sobre otra.
  const setHoja = (/** @type {typeof hoja} */ h) => { if (h && !ancho) setAbierta(null); ponerHoja(h); };
  const [busca, setBusca] = useState(false);
  const { run, busy, toast } = useAction();

  /** Hace algo, dice cómo salió y vuelve a leer: otra persona pudo cambiar algo al mismo tiempo. */
  const hacer = async (/** @type {() => Promise<any>} */ f) => {
    const bien = await run(async () => {
      const r = await f();
      // Deshacer también vuelve a leer.
      return r?.undo ? { ...r, undo: async () => { try { return await r.undo(); } finally { await datos.reload(); } } } : r;
    });
    await datos.reload();
    return bien;
  };

  const d = datos.data;
  // Con más de mil contactos no caben todos en una lectura: se dice, para que nadie crea que esa persona no existe.
  const faltanContactos = d && !d.todosLosContactos;
  // Hoy corre el reloj; un día pasado ya terminó, y uno que viene no ha empezado.
  const ahora = dia === hoy ? minutesOf(reloj) : dia < hoy ? 1440 : 0;
  const persona = (/** @type {number} */ c) => ({ id: c, name: d?.nombres.get(c) ?? `Contacto n.º ${c}`, look: d?.retratos.get(c) ?? null });
  const clases = d?.clases ?? [];
  const deClase = (/** @type {string | number} */ id) => (d?.puestos ?? []).filter((p) => p.data.clase === id);
  /** @type {DayEvent[]} */
  const eventos = clases.map((c) => ({
    id: c.id, room: c.data.salon, start: minutesOf(c.data.inicio), end: Math.max(minutesOf(c.data.inicio) + 10, dayOf(c.data.fin) === dia ? minutesOf(c.data.fin) : 1440), title: c.data.nombre, seats: c.data.cupo,
    tone: TONES[academia.SALONES.findIndex((s) => s.id === c.data.salon) % TONES.length], host: c.data.profesor ? { name: c.data.profesor } : undefined,
    people: deClase(c.id).map((p) => ({ ...persona(p.data.contacto), state: 'dijo' in p && p.dijo ? (p.dijo === 'voy' ? /** @type {const} */ ('coming') : /** @type {const} */ ('absent')) : ESTADO[p.data.asistencia] })),
  }));
  // El día va de la primera a la última clase; vacío, el horario de siempre.
  const desde = eventos.length ? Math.min(...eventos.map((e) => Math.floor(e.start / 60) * 60)) : academia.HORARIO.abre;
  const hasta = eventos.length ? Math.max(...eventos.map((e) => Math.ceil(e.end / 60) * 60)) : academia.HORARIO.cierra;

  /** Lo que te necesita sale de los datos: respuestas pendientes, listas sin tomar y cupos libres de lo que viene. @type {(Need & { hace: () => void, noHay?: () => void })[]} */
  const pendientes = eventos.flatMap((e) => {
    const c = clases.find((x) => x.id === e.id);
    if (!c) return [];
    const quien = e.host ?? { name: e.title };
    const algo = [];
    if (c.data.estado === 'por_aprobar') algo.push({ id: `a-${e.id}`, event: e.id, who: quien, label: `Cancelar ${e.title}: sin respuesta`, pill: 'Por aprobar', title: `Pediste cancelar ${e.title}`, detail: 'Sigue en pie hasta que alguien lo apruebe en Meteor.', yes: 'Ver si ya respondieron', no: 'Después', hace: () => revisar(c) });
    else if (e.start + 10 <= ahora && e.end > ahora && e.people.length > 0 && !e.people.some((p) => p.state === 'here')) algo.push({ id: `l-${e.id}`, event: e.id, who: quien, label: `Falta la lista de ${e.title}`, pill: 'Sin lista', title: `${e.title} empezó y nadie tomó lista`, detail: `Van ${ahora - e.start} minutos.`, yes: 'Tomar lista', no: 'Después', hace: () => setAbierta(e.id) });
    else if (e.start > ahora && e.start - ahora < MEDIO_DIA && e.seats && e.seats - e.people.length === 1) algo.push({ id: `c-${e.id}`, event: e.id, who: quien, label: `Un cupo libre en ${e.title}`, pill: 'Un cupo libre', title: `Queda un cupo en ${e.title}`, detail: `Empieza a las ${clock(e.start, true)}.`, yes: 'Ocuparlo', no: 'Después', good: true, hace: () => setHoja({ que: 'cupo', clase: c.id }) });
    return algo;
  });
  const mostrar = d?.mostrar ?? [];
  if (mostrar.length > 0) {
    pendientes.push({ id: 'mostrar', event: '', who: { name: 'Alumnos' }, label: 'Los alumnos no ven los últimos cambios', pill: `${mostrar.length} por mostrar`, title: 'Los alumnos no ven los últimos cambios', detail: 'Al mostrarlos, cada uno ve solo sus clases de este día. No les llega ningún mensaje.', yes: 'Mostrárselos', no: 'Después', good: true, hace: () => hacer(async () => { const mal = await alumnos.mostrarles(mostrar); return mal ? { problem: `${mal} no se pudieron. Los demás ya los ven.` } : 'Listo. Cada alumno ve lo suyo.'; }) });
  }
  for (const p of (d?.pedidos ?? []).slice(0, 5)) {
    const quien = persona(Number(p.for_contact));
    const cerrar = (/** @type {'listo' | 'no_hay'} */ e) => hacer(async () => { await alumnos.cerrarPedido(p, e); return e === 'listo' ? 'Respondido: listo.' : 'Respondido: no se pudo.'; });
    pendientes.push({ id: `p-${p.id}`, event: '', who: quien, label: `${quien.name} pide una clase`, pill: 'Pedido', title: `${quien.name}: «${p.data.que}»`, detail: `${p.data.dia ? `Para el ${formatDate(p.data.dia, { weekday: 'long', day: 'numeric', month: 'short' })}. ` : ''}Ocúpale el cupo primero, y después márcalo.`, yes: 'Ya está', no: 'No se puede', good: true, hace: () => cerrar('listo'), noHay: () => cerrar('no_hay') });
  }
  const pendiente = pendientes.find((n) => n.id === decide) ?? null;
  const ver = (/** @type {Need} */ n) => { setSeccion('dia'); setAbierta(null); setDecide(n.id); };

  const revisar = (/** @type {import('./academia.js').Clase} */ c) => hacer(async () => ({ pending: 'Todavía no han respondido.', approved: `${c.data.nombre} quedó cancelada.`, rejected: 'No lo aprobaron: la clase sigue.', expired: 'La solicitud venció: la clase sigue.' })[await academia.revisarCancelacion(c)]);
  const marcar = (/** @type {DayEvent} */ e, /** @type {string | number} */ contacto) => {
    const p = deClase(e.id).find((x) => x.data.contacto === contacto);
    if (p) hacer(async () => { await academia.marcar(p, p.data.asistencia === 'llego' ? 'falto' : 'llego'); });
  };

  const ya = eventos.filter((e) => e.start <= ahora && e.end > ahora);
  const adentro = ya.flatMap((e) => e.people);
  const salones = new Set(ya.map((e) => e.room)).size;
  const calma = !d ? (datos.loading ? 'Un momento.' : 'No pudimos leer el día.') : eventos.length === 0 ? 'Un día sin clases.' : dia !== hoy ? `${eventos.length} clases.` : ya.length === 0 ? 'Nada en curso.' : 'Todo en marcha.';
  const detalle = dia === hoy && ya.length > 0 ? `${adentro.filter((p) => p.state === 'here').length} de ${adentro.length} alumnos ya están en clase, en ${salones === 1 ? 'un salón' : `${salones} salones`}.` : eventos.length ? `${eventos.reduce((n, e) => n + e.people.length, 0)} puestos ocupados.` : undefined;
  return (
    <PulsoFrame
      brand={marca} section={seccion} onSection={(s) => { setSeccion(s); setDecide(null); setAbierta(null); }} time={clock(minutesOf(reloj), true)} needs={pendientes} onNeed={ver} onSearch={() => setBusca(true)}
      sections={[{ id: 'dia', label: 'El día', icon: 'day' }, { id: 'alumnos', label: 'Alumnos', icon: 'people' }, { id: 'precios', label: 'Precios', icon: /** @type {any} */ ('note') }]}
    >
      {seccion === 'dia' && (
        <>
          <main className="dia">
            {faltanContactos && <Banner>Tienes más de mil contactos y aquí salen mil. A los demás no los puedes escoger desde esta app.</Banner>}
            <div className="cabeza">
              <Headline calm={calma} need={pendientes[0]} onNeed={ver} detail={detalle} />
              <div className="k-actions">
                <div className="dias">
                  <Button variant="ghost" icon aria-label="Día anterior" onClick={() => setDia(otroDia(dia, -1))}><Icon name="left" /></Button>
                  <b>{dia === hoy ? 'Hoy' : formatDate(dia, { weekday: 'long', day: 'numeric', month: 'short' })}</b>
                  <Button variant="ghost" icon aria-label="Día siguiente" onClick={() => setDia(otroDia(dia, 1))}><Icon name="right" /></Button>
                </div>
                <Button variant="secondary" onClick={() => setHoja({ que: 'prueba' })}>Clase de prueba</Button>
                <Button onClick={() => setHoja({ que: 'nueva' })}>Nueva clase</Button>
              </div>
            </div>
            <Load from={datos} isEmpty={() => eventos.length === 0} empty={<EmptyState title="No hay clases este día" description="Crea la primera: escoges el salón y la hora, y no se cruza con otra." action={<Button onClick={() => setHoja({ que: 'nueva' })}>Nueva clase</Button>} />}>
              {() => (
                <Day
                  rooms={academia.SALONES} events={eventos} now={ahora} from={desde} to={hasta} needs={pendientes} onNeed={ver} open={abierta} onOpen={(id) => { setDecide(null); setAbierta(id); }} focus={pendiente?.event ?? senala} onPresence={(e, p) => marcar(e, p.id)}
                  renderOpen={(e) => (
                    <EventDetail
                      event={e} onPresence={(p) => marcar(e, p.id)} onSeat={() => setHoja({ que: 'cupo', clase: Number(e.id) })}
                      actions={(
                        <>
                          {clases.find((c) => c.id === e.id)?.data.estado === 'por_aprobar' && <Badge variant="info">Por aprobar</Badge>}
                          <Button size="sm" variant="secondary" onClick={() => setHoja({ que: 'clase', clase: Number(e.id) })}>Cambiar</Button>
                          {e.people.some((p) => p.state !== 'here') && <Button size="sm" busy={busy} onClick={() => hacer(async () => `Lista de ${e.title}: ${await academia.llegaronTodos(deClase(e.id))} más.`)}>Llegaron todos</Button>}
                        </>
                      )}
                    />
                  )}
                />
              )}
            </Load>
          </main>
          <NeedsBar needs={pendientes} onNeed={ver} onPoint={(n) => setSenala(n?.event ?? null)} />
          <NeedCard need={pendiente} busy={busy} onYes={() => { pendiente?.hace(); setDecide(null); }} onNo={() => { pendiente?.noHay?.(); setDecide(null); }} onClose={() => setDecide(null)} />
        </>
      )}
      {seccion === 'alumnos' && <Alumnos hoy={hoy} persona={persona} onOpen={(c) => setHoja({ que: 'alumno', contacto: c })} />}
      {seccion === 'precios' && <Precios />}
      <Hoja
        hoja={hoja} onClose={() => setHoja(null)} dia={dia} hoy={hoy} datos={d} persona={persona} busy={busy}
        hacer={async (f) => { if (await hacer(f)) setHoja(null); }} revisar={(c) => { setHoja(null); revisar(c); }}
      />
      <CommandPalette open={busca} onOpen={setBusca} placeholder="Alumno, clase o acción" commands={[
        { id: 'nueva', label: 'Nueva clase', icon: 'plus', run: () => setHoja({ que: 'nueva' }) },
        { id: 'prueba', label: 'Agendar una clase de prueba', icon: 'calendar', run: () => setHoja({ que: 'prueba' }) },
        ...eventos.map((e) => ({ id: `c-${e.id}`, label: e.title, detail: `${clock(e.start)} · ${academia.SALONES.find((s) => s.id === e.room)?.name}`, icon: /** @type {const} */ ('day'), run: () => { setSeccion('dia'); setAbierta(e.id); } })),
        ...[...(d?.nombres ?? [])].map(([id, name]) => ({ id: `p-${id}`, label: name, who: persona(id), run: () => setHoja({ que: 'alumno', contacto: id }) })),
      ]} />
      {toast}
    </PulsoFrame>
  );
}

/** @param {{ hoy: string, persona: (c: number) => { id: number, name: string, look: number | null }, onOpen: (contacto: number) => void }} props */
function Alumnos({ hoy, persona, onOpen }) {
  const r = useLoad(() => academia.ritmos(hoy), [hoy]);
  if (r.data === undefined) return <main className="per">{r.error ? <Banner tone="danger" action={<Button size="sm" variant="secondary" onClick={r.reload}>Reintentar</Button>}>{errorText(r.error)}</Banner> : <Loading />}</main>;
  const filas = r.data.alumnos.map((a, i) => ({
    ...persona(a.contacto), tone: TONES[i % TONES.length], weeks: a.semanas, detail: `${a.total} ${a.total === 1 ? 'clase' : 'clases'} en 12 semanas`,
    alert: a.sinVenir >= 3, note: a.sinVenir >= 3 ? `${a.sinVenir} semanas sin venir` : a.sinVenir === 0 ? 'Vino esta semana' : 'Vino hace poco', falta: a.sinVenir,
  })).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return (
    <>
      {!r.data.completo && <Banner>Son muchas clases: se muestran las más recientes que alcanzaron a cargar.</Banner>}
      <PeopleList
        groups={[{ id: 'idos', label: 'Dejaron de venir', people: filas.filter((f) => f.alert) }, { id: 'todos', label: 'Todos', people: filas }]} onOpen={(p) => onOpen(Number(p.id))}
        empty={<EmptyState title={filas.length ? 'Nadie ha dejado de venir' : 'Todavía no hay asistencia'} description={filas.length ? undefined : 'Aparecen aquí cuando tomas lista en sus clases.'} />}
      />
    </>
  );
}
