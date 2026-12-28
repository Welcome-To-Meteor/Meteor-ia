import { useState } from 'react';
import { CARGADO, CASOS, CUPO_DEL_CAMION, DIAS, PEDIDOS } from './datos.js';
import { AllDone, Capacity, Decision, FactLine, FocoFrame, HabitBars, Limit, money, PaymentDots, Runway, Strip } from './foco/foco.jsx';
import { Badge, Banner, Button, Loading, Table, useAction, useMeteor } from './kit/kit.jsx';
import { CommandPalette, Icon } from './kit/vivo.jsx';
import { marca } from './marca/marca.js'; // sale de marca.json

/** El punto de partida de Foco, con datos inventados. */
export function App() {
  const fase = useMeteor();
  if (fase === 'cargando') return <main className="k-page"><Loading /></main>;
  if (fase === 'sin-conexion') return <main className="k-page"><Banner tone="danger">No pudimos conectar con Meteor. Cierra la app y ábrela de nuevo desde Meteor.</Banner></main>;
  return <Pedidos />;
}

/** @typedef {(typeof CASOS)[number]} Caso */
/** @typedef {Caso['salidas'][number]} Salida */

/** @type {Record<string, string>} */
const LARGO = { vie: 'viernes', sáb: 'sábado', lun: 'lunes', mar: 'martes', mié: 'miércoles', jue: 'jueves' };
/** Lo que queda en bodega cada día si se escoge esa salida. */
function porDia(/** @type {Caso} */ c, /** @type {Salida} */ s) {
  let v = c.inventario - s.cajas + (s.cambia ?? 0);
  return DIAS.map((_, d) => {
    if (c.entra?.[0] === d) v += c.entra[1];
    const hoy = Math.max(0, v);
    v = Math.max(0, v - c.uso);
    return hoy;
  });
}

function Pedidos() {
  const [seccion, setSeccion] = useState('decidir');
  const [decididos, setDecididos] = useState(/** @type {Record<number, string>} */ ({}));
  const [actual, setActual] = useState(CASOS[0].id);
  const [salida, setSalida] = useState('a');
  const [busca, setBusca] = useState(false);
  const { run, toast } = useAction();

  const abiertos = CASOS.filter((c) => !decididos[c.id]);
  const caso = abiertos.find((c) => c.id === actual) ?? abiertos[0];
  const ir = (/** @type {number | string} */ id) => { setActual(Number(id)); setSalida('a'); setSeccion('decidir'); };
  const mover = (/** @type {1 | -1} */ paso) => { if (caso) ir(abiertos[(abiertos.indexOf(caso) + paso + abiertos.length) % abiertos.length].id); };
  /** En tu app, aquí va `records.update`; y si la salida avisa o cobra, una acción o un flujo. */
  function decidir() {
    if (!caso) return;
    const antes = decididos;
    const escogida = caso.salidas.find((s) => s.id === salida);
    setDecididos({ ...decididos, [caso.id]: salida });
    const sigue = abiertos[abiertos.indexOf(caso) + 1] ?? abiertos[0];
    ir(sigue.id);
    run(async () => ({ done: `${caso.tienda}: ${escogida?.label.toLowerCase()}.`, undo: async () => { setDecididos(antes); ir(caso.id); } }));
  }
  return (
    <FocoFrame
      brand={marca} section={seccion} onSection={setSeccion} onSearch={() => setBusca(true)} status={<><Icon name="truck" /><span>Salen a las</span><b>8:00</b></>}
      sections={[{ id: 'decidir', label: 'Por decidir', count: abiertos.length }, { id: 'pedidos', label: 'Pedidos' }]}
    >
      {seccion === 'decidir' && (
        <main className="hoy">
          <Strip current={caso?.id} onPick={ir} items={PEDIDOS.map((p) => ({ id: p.id, label: `${p.tienda} · ${money(p.valor)}`, size: p.valor, state: decididos[p.id] ? 'decided' : CASOS.some((c) => c.id === p.id) ? 'waiting' : undefined }))}>
            <b className="num">{PEDIDOS.length - abiertos.length}</b> de {PEDIDOS.length} pedidos de anoche ya están cargados.
          </Strip>
          {caso ? <Caso key={caso.id} caso={caso} salida={salida} onSalida={setSalida} onDecidir={decidir} onMover={mover} decididos={decididos} /> : <AllDone title="Listo. Salen los tres camiones." detail={`Decidiste ${CASOS.length} casos.`} action={<Button onClick={() => setSeccion('pedidos')}>Ver los pedidos</Button>} />}
        </main>
      )}
      {seccion === 'pedidos' && (
        <main className="ped">
          <Table
            caption="Pedidos de anoche" rows={PEDIDOS} sort={{ key: 'valor', dir: 'desc' }}
            columns={[
              { key: 'tienda', header: 'Tienda' }, { key: 'producto', header: 'Producto' }, { key: 'cajas', header: 'Cajas', align: 'right' }, { key: 'valor', header: 'Valor', align: 'right', render: (p) => money(p.valor) }, { key: 'ruta', header: 'Ruta' },
              { key: 'estado', header: 'Estado', value: (p) => (abiertos.some((c) => c.id === p.id) ? 0 : 1), render: (p) => (abiertos.some((c) => c.id === p.id) ? <Button size="sm" variant="danger" onClick={() => ir(p.id)}>Te espera</Button> : <Badge>Cargado</Badge>) },
            ]}
          />
        </main>
      )}
      <CommandPalette open={busca} onOpen={setBusca} placeholder="Tienda, pedido o acción" commands={[
        ...abiertos.map((c) => ({ id: `d-${c.id}`, label: `Decidir ${c.tienda}`, detail: 'te espera', who: c.quien, run: () => ir(c.id) })),
        { id: 'pedidos', label: 'Ver los pedidos', icon: 'box', run: () => setSeccion('pedidos') },
      ]} />
      {toast}
    </FocoFrame>
  );
}

/** @param {{ caso: Caso, salida: string, onSalida: (id: string) => void, onDecidir: () => void, onMover: (paso: 1 | -1) => void, decididos: Record<number, string> }} props */
function Caso({ caso: c, salida, onSalida, onDecidir, onMover, decididos }) {
  const s = c.salidas.find((x) => x.id === salida) ?? c.salidas[0];
  const cargado = CARGADO[c.camion] + CASOS.filter((x) => x.camion === c.camion && decididos[x.id]).reduce((n, x) => n + (x.salidas.find((y) => y.id === decididos[x.id])?.cajas ?? 0), 0);
  const dias = porDia(c, s);
  const acaba = dias.findIndex((v) => v <= 0);
  return (
    <Decision
      who={c.quien} place={c.tienda} title={c.titulo} why={c.porque} ways={c.salidas} way={s.id} onWay={onSalida} onDecide={onDecidir} onMove={onMover}
      proof={c.prueba === 'pagos' ? <PaymentDots days={c.pagos} label="Sus últimos ocho pagos: cuántos días antes o después" />
        : c.prueba === 'habito' ? <HabitBars values={[6, 6, 5, 6, 7, 6, 6, 5, 6, 18]} label="Cajas de café en cada pedido" />
          : <FactLine label="Tiendas de su cuadra que ya te compran" steps={[{ label: 'El Vecino', detail: '3 años' }, { label: 'Merca Ya', detail: '14 meses' }, { label: 'El Portal', detail: '8 meses' }, { label: c.tienda, detail: 'Hoy' }]} />}
      effects={(
        <>
          <Capacity truck label={`Camión ${c.camion + 1}`} used={cargado} added={s.cajas} swapped={s.cambia} total={CUPO_DEL_CAMION} unit="cajas" />
          <Runway label={`En tu bodega: ${c.producto.toLowerCase()}`} points={dias} days={DIAS} max={Math.max(...c.salidas.flatMap((x) => porDia(c, x)))} ends={acaba < 0 ? 'Alcanza toda la semana' : acaba === 0 ? 'Se acaba hoy' : acaba === 1 ? 'Alcanza solo hoy' : `Alcanza hasta el ${LARGO[DIAS[acaba - 1]]}`} />
          <Limit label={`${c.tienda} debería`} value={s.debe} limit={c.cupo} limitLabel="Cupo" />
        </>
      )}
    />
  );
}
