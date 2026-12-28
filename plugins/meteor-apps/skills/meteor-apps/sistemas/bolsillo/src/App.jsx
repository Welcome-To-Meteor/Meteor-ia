import { useState } from 'react';
import { LiftSet, Moment, Pass, PickSheet, plates, PocketFrame, QuietButton, SlideToConfirm, StackChart, WeekDots } from './bolsillo/bolsillo.jsx';
import { HOY, OTRAS, SEMANA, SEMANAS, SERIES, YO } from './datos.js';
import claro from './img/momento-claro.webp';
import oscuro from './img/momento-oscuro.webp';
import { Banner, Loading, useAction, useMeteor } from './kit/kit.jsx';
import { marca } from './marca/marca.js'; // sale de marca.json

/** El punto de partida de Bolsillo, con datos inventados. */
export function App() {
  const fase = useMeteor();
  if (fase === 'cargando') return <main className="k-page"><Loading /></main>;
  if (fase === 'sin-conexion') return <main className="k-page"><Banner tone="danger">No pudimos conectar con Meteor. Cierra la app y ábrela de nuevo desde Meteor.</Banner></main>;
  return <Entreno />;
}

const kilos = (/** @type {number} */ n) => String(n).replace('.', ',');

function Entreno() {
  const [pestana, setPestana] = useState(/** @type {string | null} */ (null));
  const [voy, setVoy] = useState(false);
  const [cambio, setCambio] = useState(/** @type {(typeof OTRAS)[number] | null} */ (null));
  const [escoge, setEscoge] = useState(false);
  const [peso, setPeso] = useState(72.5);
  const [series, setSeries] = useState(SERIES);
  const { run, toast } = useAction();

  /** En tu app, aquí va `records.update`; si la hora sale de la agenda, la acción `bookings.create`. */
  function reponer(/** @type {string} */ id) {
    const antes = { voy, cambio };
    const otra = OTRAS.find((o) => o.id === id) ?? null;
    setCambio(otra);
    setVoy(true);
    setEscoge(false);
    run(async () => ({ done: `Quedó: ${otra?.label}`, undo: async () => { setVoy(antes.voy); setCambio(antes.cambio); } }));
  }
  const [dia, hora] = cambio ? cambio.label.split(', ') : ['Hoy', HOY.hora];
  return (
    <>
      <PocketFrame
        brand={marca} me={YO} tab={pestana} onTab={setPestana}
        moment={(
          <Moment brand={marca} me={YO} day={dia} hour={hora.split(' ')[0]} title={cambio?.who ? `Empuje con ${cambio.who.name.split(' ')[0]}` : HOY.titulo} place={HOY.lugar} image={{ light: claro, dark: oscuro }} near={voy}>
            {voy
              ? <Pass title={cambio ? 'Cambio hecho' : 'Te esperan'} detail={cambio ? `Nos vemos: ${cambio.label}` : 'Sal a las 6:05 y llegas a las 6:24.'} action={<QuietButton onClick={() => setEscoge(true)}>Cambiar</QuietButton>} next={{ title: 'Hoy subes a 72,5', detail: 'La semana pasada te sobraron dos repeticiones.', onOpen: () => setPestana('hacer') }} />
              : <SlideToConfirm note={HOY.falta} label="Desliza si vas" onConfirm={() => setVoy(true)} other={<QuietButton onClick={() => setEscoge(true)}>Hoy no puedo</QuietButton>} />}
          </Moment>
        )}
        tabs={[
          { id: 'hacer', label: 'Entrenar', icon: 'weights', view: <LiftSet title="Press de banca" detail="Primero de cinco. Dani te asiste en la última serie." weight={peso} onWeight={setPeso} done={series} sets={4} target={8} onSet={(s) => setSeries([...series, s])} /> },
          {
            id: 'avance', label: 'Avance', icon: 'bars', view: (
              <StackChart
                title={<>Pasaste de {SEMANAS[0]} a <b className="num">{kilos(SEMANAS[SEMANAS.length - 1])}</b></>} detail="Press de banca, doce semanas. Cada columna es lo que le pusiste a la barra."
                stacks={SEMANAS.map((kg, i) => ({ id: i, name: `${kilos(kg)} kg`, note: i === SEMANAS.length - 1 ? 'Esta semana. Tu mejor marca.' : `Hace ${SEMANAS.length - 1 - i} semanas`, parts: plates(kg).map(([size, color]) => ({ size, color })) }))}
              >
                <WeekDots title="Tu semana" values={SEMANA} unit="minutos" />
              </StackChart>
            ),
          },
        ]}
      >
        <PickSheet open={escoge} title="No pierdes la clase" detail="Escoge cuándo la repones. No cuesta nada si avisas antes de las 6:00." options={OTRAS} confirm="Reponerla" onPick={reponer} onClose={() => setEscoge(false)} />
      </PocketFrame>
      {toast}
    </>
  );
}
