import { useState } from 'react';
import { AHORA, EVENTS, NEEDS, PEOPLE, ROOMS } from './datos.js';
import { Banner, Button, Loading, useAction, useMeteor } from './kit/kit.jsx';
import { CommandPalette } from './kit/vivo.jsx';
import { marca } from './marca/marca.js'; // sale de marca.json
import { clock, Day, EventDetail, Headline, NeedCard, NeedsBar, PeopleList, PersonPage, PulsoFrame } from './pulso/pulso.jsx';

/** El punto de partida de Pulso, con datos inventados. Una app de verdad con las mismas piezas: ejemplos/academia. */
export function App() {
  const fase = useMeteor();
  if (fase === 'cargando') return <main className="k-page"><Loading /></main>;
  if (fase === 'sin-conexion') return <main className="k-page"><Banner tone="danger">No pudimos conectar con Meteor. Cierra la app y ábrela de nuevo desde Meteor.</Banner></main>;
  return <Academia />;
}

function Academia() {
  const [seccion, setSeccion] = useState('dia');
  const [clases, setClases] = useState(EVENTS);
  const [pendientes, setPendientes] = useState(NEEDS);
  const [abierta, setAbierta] = useState(/** @type {string | number | null} */ (null));
  const [decide, setDecide] = useState(/** @type {(typeof NEEDS)[number] | null} */ (null));
  const [senala, setSenala] = useState(/** @type {(typeof NEEDS)[number] | null} */ (null));
  const [persona, setPersona] = useState(/** @type {(typeof PEOPLE)[number] | null} */ (null));
  const [busca, setBusca] = useState(false);
  const { run, toast } = useAction();

  /** Cambia algo en pantalla y ofrece deshacerlo. En tu app, aquí va `records.update`. */
  const cambiar = (/** @type {typeof EVENTS} */ nuevas, /** @type {string} */ dicho) => {
    const antes = clases;
    setClases(nuevas);
    return run(async () => ({ done: dicho, undo: async () => setClases(antes) }));
  };
  const lista = (/** @type {(typeof EVENTS)[number]} */ e, /** @type {string | number} */ id) =>
    setClases((cs) => cs.map((c) => (c.id !== e.id ? c : { ...c, people: c.people.map((p) => (p.id === id ? { ...p, state: p.state === 'here' ? 'absent' : 'here' } : p)) })));
  const resolver = (/** @type {(typeof NEEDS)[number]} */ n, /** @type {boolean} */ si) => {
    const antes = pendientes;
    setPendientes((p) => p.filter((x) => x.id !== n.id));
    setDecide(null);
    return run(async () => ({ done: si ? `${n.yes}: anotado.` : 'Anotado. Sigue pendiente de cómo avance.', undo: async () => setPendientes(antes) }));
  };
  const ver = (/** @type {(typeof NEEDS)[number]} */ n) => { setSeccion('dia'); setPersona(null); setAbierta(null); setDecide(n); };

  const ya = clases.filter((c) => c.start <= AHORA && c.end > AHORA);
  const adentro = ya.flatMap((c) => c.people);
  const idas = PEOPLE.filter((p) => p.alert);
  return (
    <PulsoFrame brand={marca} section={seccion} onSection={(s) => { setSeccion(s); setPersona(null); setDecide(null); }} time={clock(AHORA, true)} needs={pendientes} onNeed={ver} onSearch={() => setBusca(true)}
      sections={[{ id: 'dia', label: 'El día', icon: 'day' }, { id: 'alumnos', label: 'Alumnos', icon: 'people' }]}>
      {seccion === 'dia' && (
        <>
          <main className="dia">
            <Headline calm={pendientes.length ? 'La tarde va bien.' : 'La tarde va sola.'} need={pendientes[0]} onNeed={ver} detail={`${adentro.filter((p) => p.state === 'here').length} de ${adentro.length} alumnos ya están en clase, en ${ya.length} salones.`} />
            <Day
              rooms={ROOMS} events={clases} now={AHORA} from={14 * 60} to={21 * 60} needs={pendientes} onNeed={ver} open={abierta} onOpen={(id) => { setDecide(null); setAbierta(id); }} focus={(decide ?? senala)?.event} onPresence={(e, p) => lista(e, p.id)}
              renderOpen={(e) => (
                <EventDetail
                  event={e} room={ROOMS.find((r) => r.id === e.room)?.name} onPresence={(p) => lista(e, p.id)}
                  actions={<Button size="sm" onClick={() => cambiar(clases.map((c) => (c.id === e.id ? { ...c, people: c.people.map((p) => ({ ...p, state: p.state === 'coming' ? 'here' : p.state })) } : c)), `Lista de ${e.title} guardada.`)}>Llegaron todos</Button>}
                />
              )}
            />
          </main>
          <NeedsBar needs={pendientes} onNeed={ver} onPoint={setSenala} last={<>Emilia confirmó por WhatsApp <small>hace 9 min</small></>} />
          <NeedCard need={decide} onYes={(n) => resolver(n, true)} onNo={(n) => resolver(n, false)} onClose={() => setDecide(null)} />
        </>
      )}
      {seccion === 'alumnos' && !persona && <PeopleList groups={[{ id: 'idas', label: 'Se están yendo', people: idas }, { id: 'todos', label: 'Todos', people: PEOPLE }]} onOpen={setPersona} />}
      {seccion === 'alumnos' && persona && (
        <PersonPage person={persona} back="Alumnos" onBack={() => setPersona(null)} title={persona.alert ? 'Venía cada semana y paró' : `${persona.weeks.filter(Boolean).length} de 14 semanas`} hint="Alto de cada barra: minutos de práctica esa semana. Punto: no vino." months={['oct', 'nov', 'dic']} />
      )}
      <CommandPalette open={busca} onOpen={setBusca} placeholder="Alumno, clase o acción" commands={[
        ...clases.map((c) => ({ id: `c-${c.id}`, label: c.title, detail: `${clock(c.start)} · ${ROOMS.find((r) => r.id === c.room)?.name}`, icon: /** @type {const} */ ('calendar'), run: () => { setSeccion('dia'); setPersona(null); setAbierta(c.id); } })),
        ...PEOPLE.map((p) => ({ id: `p-${p.id}`, label: p.name, detail: p.detail, who: p, run: () => { setSeccion('alumnos'); setPersona(p); } })),
      ]} />
      {toast}
    </PulsoFrame>
  );
}
