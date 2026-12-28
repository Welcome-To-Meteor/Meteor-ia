import { useEffect, useState } from 'react';
import { APARTAMENTOS, VISITAS } from './datos.js';
import ancho1 from './img/ancho-6_6.webp';
import ancho2 from './img/ancho-10.webp';
import ancho3 from './img/ancho-14.webp';
import ancho4 from './img/ancho-17_2.webp';
import ancho5 from './img/ancho-18_5.webp';
import alto1 from './img/alto-6_6.webp';
import alto2 from './img/alto-12.webp';
import alto3 from './img/alto-17_4.webp';
import alto4 from './img/alto-18_5.webp';
import { Banner, Button, Loading, useAction, useMeteor } from './kit/kit.jsx';
import { Avatar, Sheet } from './kit/vivo.jsx';
import { BackLink, DayDial, hourText, InterestRow, Legend, PhraseFilter, PhraseResults, Place, PlaceFrame, PlacePanel, SunBand } from './lugar/lugar.jsx';
import { marca } from './marca/marca.js'; // sale de marca.json

/** El punto de partida de Lugar, con un edificio inventado. */
export function App() {
  const fase = useMeteor();
  if (fase === 'cargando') return <main className="k-page"><Loading /></main>;
  if (fase === 'sin-conexion') return <main className="k-page"><Banner tone="danger">No pudimos conectar con Meteor. Cierra la app y ábrela de nuevo desde Meteor.</Banner></main>;
  return <Edificio />;
}

const [ABRE, CIERRA] = [6.6, 18.5];
/** Las imágenes, por hora. `anchor`: dónde está lo importante a lo ancho, de 0 a 1. */
const ANCHA = { size: /** @type {[number, number]} */ ([1680, 1120]), anchor: 0.59, lights: [{ hour: 6.6, src: ancho1 }, { hour: 10, src: ancho2 }, { hour: 14, src: ancho3 }, { hour: 17.2, src: ancho4 }, { hour: 18.5, src: ancho5 }] };
const ALTA = { size: /** @type {[number, number]} */ ([860, 1860]), lights: [{ hour: 6.6, src: alto1 }, { hour: 12, src: alto2 }, { hour: 17.4, src: alto3 }, { hour: 18.5, src: alto4 }] };
const SOL = { manana: [6.6, 11.4], medio: [9.6, 14.4] };
const millones = (/** @type {number} */ n) => `$\u00a0${n.toLocaleString('es-CO')}\u00a0millones`;
const ESTADO = { libre: 'free', visita: 'busy', separado: 'held', vendido: 'sold' };

function Edificio() {
  const [seccion, setSeccion] = useState('elegir');
  const [hora, setHora] = useState(() => (document.documentElement.dataset.tema === 'dark' ? CIERRA : 10));
  const [activo, setActivo] = useState(/** @type {string | null} */ (null));
  const [abierto, setAbierto] = useState(/** @type {string | null} */ (null));
  const [solo, setSolo] = useState(/** @type {any} */ (null));
  const [filtro, setFiltro] = useState({ m2: 0, tope: 700, sol: '' });
  const { run, toast } = useAction();
  useEffect(() => setAbierto(null), [seccion]);

  const cumple = (/** @type {(typeof APARTAMENTOS)[number]} */ a) => !['vendido', 'separado'].includes(a.estado) && (!filtro.m2 || a.m2 === filtro.m2) && a.precio <= filtro.tope && (!filtro.sol || a.sol === filtro.sol);
  const sirven = APARTAMENTOS.filter(cumple).sort((a, b) => a.precio - b.precio);
  const equipo = seccion === 'equipo';
  const cuantos = (/** @type {string} */ e) => APARTAMENTOS.filter((a) => a.estado === e).length;
  const elegido = APARTAMENTOS.find((a) => a.id === abierto);
  const visita = VISITAS.find((v) => v.apartamento === abierto);
  /** En tu app: `bookings.slots` para las horas libres y `bookings.create` para apartar la visita. */
  const apartar = () => { setAbierto(null); return run(async () => 'Aquí se abrirían las horas libres de tu agenda.'); };

  const ficha = elegido && (
    <>
      <h2 className="num">{elegido.id}</h2>
      <p className="lin">{elegido.m2} m² · piso {elegido.piso} · {millones(elegido.precio)}</p>
      <SunBand label="Sol en la sala" from={SOL[elegido.sol][0]} to={SOL[elegido.sol][1]} start={ABRE} end={CIERRA} />
      <p className="ent">{hora >= SOL[elegido.sol][0] && hora <= SOL[elegido.sol][1] ? `A las ${hourText(hora)} el sol entra a la sala.` : `A las ${hourText(hora)} no le da el sol.`}</p>
    </>
  );
  return (
    <PlaceFrame brand={marca} section={seccion} onSection={setSeccion} night={hora > 17.55} sections={[{ id: 'elegir', label: 'Elegir' }, { id: 'equipo', label: 'Equipo' }]}>
      <main className={`elige${equipo ? ' ven' : ''}`}>
        <Place
          alt="El edificio Laurel 84 a la hora escogida" wide={ANCHA} tall={ALTA} hour={hora} active={activo} onActive={setActivo} onPick={setAbierto} only={equipo ? solo : null} panel={equipo} filtering={!equipo && (!!filtro.m2 || !!filtro.sol || filtro.tope < 700)}
          spots={APARTAMENTOS.map((a) => {
            const v = VISITAS.find((x) => x.apartamento === a.id);
            return {
              id: a.id, wide: a.wide, tall: a.tall, label: `Apartamento ${a.id}, ${a.m2} metros`, who: equipo ? v?.quien : undefined,
              tag: a.estado === 'vendido' ? 'Vendido' : a.estado === 'separado' && !equipo ? 'Separado' : equipo && v ? v.quien.name : millones(a.precio),
              state: /** @type {any} */ (equipo ? ESTADO[a.estado] : cumple(a) ? 'match' : ['vendido', 'separado'].includes(a.estado) ? 'off' : 'dim'),
            };
          })}
        />
        {!equipo && (
          <>
            <PhraseResults
              active={activo} onActive={setActivo} onPick={setAbierto} items={sirven.map((a) => ({ id: a.id, detail: `${a.m2} m²`, price: millones(a.precio) }))}
              count={sirven.length ? <><b className="num">{sirven.length}</b> {sirven.length === 1 ? 'apartamento para ti' : 'apartamentos para ti'}</> : 'Ninguno así. Sube un poco el tope.'}
              phrase={(
                <PhraseFilter
                  start="Un apartamento" onChange={(id, v) => setFiltro({ ...filtro, [id]: v })}
                  parts={[
                    { id: 'm2', hint: 'Tamaño', value: filtro.m2, options: [{ value: 0, label: 'de cualquier tamaño' }, { value: 74, label: 'de 74 metros' }, { value: 92, label: 'de 92 metros' }] },
                    { id: 'tope', hint: 'Precio', value: filtro.tope, options: [700, 650, 600, 550, 500].map((n) => ({ value: n, label: `hasta ${n} millones` })) },
                    { id: 'sol', hint: 'Sol', value: filtro.sol, options: [{ value: '', label: 'sin importar el sol' }, { value: 'manana', label: 'con sol en la mañana' }, { value: 'medio', label: 'con sol al mediodía' }] },
                  ]}
                />
              )}
            />
            <DayDial hour={hora} onHour={setHora} from={ABRE} to={CIERRA} />
            <Sheet open={!!elegido} onClose={() => setAbierto(null)} label={`Apartamento ${abierto}`}><div className="vd">{ficha}<div className="k-actions"><Button onClick={apartar}>Ir a verlo</Button></div></div></Sheet>
          </>
        )}
        {equipo && (
          <PlacePanel>
            {elegido ? (
              <>
                <BackLink label="Todos" onClick={() => setAbierto(null)} />
                {ficha}
                {visita && <><div className="con"><Avatar who={visita.quien} size={48} /><span><b>{visita.quien.name}</b><small>{visita.cuando}</small></span></div><p>{visita.nota}</p></>}
              </>
            ) : (
              <>
                <h1><b className="num">{APARTAMENTOS.length - cuantos('vendido')}</b> por vender</h1>
                <p className="lin">{cuantos('vendido')} vendidos: {millones(APARTAMENTOS.filter((a) => a.estado === 'vendido').reduce((n, a) => n + a.precio, 0))}.</p>
                <Legend only={solo} onOnly={setSolo} items={[{ state: 'busy', label: 'Con visita', count: cuantos('visita') }, { state: 'held', label: 'Separados', count: cuantos('separado') }, { state: 'free', label: 'Libres', count: cuantos('libre') }, { state: 'sold', label: 'Vendidos', count: cuantos('vendido') }]} />
                <h3>Los más cerca de firmar</h3>
                {[...VISITAS].sort((a, b) => b.cerca - a.cerca).map((v) => <InterestRow key={v.apartamento} who={v.quien} detail={v.cuando} spot={v.apartamento} near={v.cerca} active={activo === v.apartamento} onActive={setActivo} onPick={() => setAbierto(v.apartamento)} />)}
              </>
            )}
          </PlacePanel>
        )}
      </main>
      {toast}
    </PlaceFrame>
  );
}
