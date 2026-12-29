import { useState } from 'react';
import { Badge, Button, EmptyState, Fields, formatDate, formatTime, Input, List, Load, Textarea, useAction, useLoad } from './kit/kit.jsx';
import { Sheet } from './kit/vivo.jsx';
import { marca } from './marca/marca.js';
import * as alumnos from './para-alumnos.js';
import { TONES } from './pulso/pulso.jsx';

/** @typedef {import('./para-alumnos.js').MiClase} MiClase */
/** El mismo color para la misma clase, todas las semanas. */
const tono = (/** @type {string} */ nombre) => TONES[[...nombre].reduce((n, l) => n + l.charCodeAt(0), 0) % TONES.length];
const cuando = (/** @type {string} */ iso) => formatDate(iso, { weekday: 'long', day: 'numeric', month: 'long' });
/** @type {Record<string, { variant: 'success' | 'neutral' | 'info', texto: string }>} */
const DE_PEDIDO = { listo: { variant: 'success', texto: 'Listo' }, no_hay: { variant: 'neutral', texto: 'No se pudo' }, nuevo: { variant: 'info', texto: 'Enviado' } };

/** Lo que ve un alumno: sus clases, si viene o no, y pedir otra. Nada de nadie más, porque Meteor no se lo entrega. */
export function MisClases() {
  const clases = useLoad(() => alumnos.misClases(), []);
  const pedidos = useLoad(alumnos.misPedidos, []);
  const [pide, setPide] = useState(false);
  const { run, busy, toast } = useAction();

  const responder = async (/** @type {MiClase} */ c, /** @type {'voy' | 'no_puedo'} */ r) => {
    await run(async () => { await alumnos.responder(c, r); return r === 'voy' ? 'Listo, te esperamos.' : 'Gracias por avisar.'; });
    await clases.reload();
  };
  return (
    <main className="mis">
      <header className="mis-cabeza">
        <p className="k-muted">{marca.nombre}</p>
        <h1>Tus clases</h1>
      </header>
      <Load from={clases} empty={<EmptyState title="No tienes clases próximas" description="Cuando la academia te inscriba en una, sale aquí." action={<Button onClick={() => setPide(true)}>Pedir una clase</Button>} />}>
        {(/** @type {MiClase[]} */ filas) => (
          <ul className="mis-lista">
            {filas.map((c) => {
              const cancelada = c.data.estado === 'cancelada';
              const empezo = Date.parse(c.data.inicio) <= Date.now();
              return (
                <li key={c.id} className={cancelada ? 'mis-clase mis-cancelada' : `mis-clase t-${tono(c.data.nombre)}`}>
                  <p className="mis-dia">{cuando(c.data.inicio)}</p>
                  <h2>{c.data.nombre}</h2>
                  <p className="k-muted">{formatTime(c.data.inicio)} a {formatTime(c.data.fin)}{c.data.salon ? ` · ${c.data.salon}` : ''}</p>
                  {cancelada ? <Badge variant="neutral">Cancelada</Badge> : empezo ? <Badge variant="success">En curso</Badge> : (
                    <div className="mis-botones" role="group" aria-label={`¿Vienes a ${c.data.nombre}?`}>
                      <Button busy={busy} variant={c.data.respuesta === 'voy' ? 'primary' : 'secondary'} aria-pressed={c.data.respuesta === 'voy'} onClick={() => responder(c, 'voy')}>Voy</Button>
                      <Button busy={busy} variant={c.data.respuesta === 'no_puedo' ? 'primary' : 'secondary'} aria-pressed={c.data.respuesta === 'no_puedo'} onClick={() => responder(c, 'no_puedo')}>No puedo</Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Load>
      {(clases.data?.length ?? 0) > 0 && <div className="k-actions"><Button variant="secondary" onClick={() => setPide(true)}>Pedir una clase</Button></div>}
      {(pedidos.data?.length ?? 0) > 0 && (
        <section aria-label="Lo que has pedido">
          <h2 className="mis-titulo">Lo que has pedido</h2>
          <List items={pedidos.data ?? []} title={(p) => p.data.que} detail={(p) => (p.data.dia ? `Para el ${cuando(p.data.dia)}` : 'Cualquier día')} action={(p) => { const e = DE_PEDIDO[p.data.estado ?? 'nuevo']; return <Badge variant={e.variant}>{e.texto}</Badge>; }} />
        </section>
      )}
      <Sheet open={pide} onClose={() => setPide(false)} label="Pedir una clase">
        {pide && <Pedir busy={busy} mandar={async (p) => { if (await run(async () => { await alumnos.pedir(p); return 'Enviado. La academia te responde aquí mismo.'; })) setPide(false); await pedidos.reload(); }} />}
      </Sheet>
      {toast}
    </main>
  );
}

/** @param {{ busy: boolean, mandar: (p: { que: string, dia: string }) => Promise<void> }} props */
function Pedir({ busy, mandar }) {
  const [que, setQue] = useState('');
  const [dia, setDia] = useState('');
  const [falta, setFalta] = useState(false);
  const enviar = () => { setFalta(!que.trim()); if (que.trim()) mandar({ que: que.trim(), dia }); };
  return (
    <div className="hoja">
      <h2>Pedir una clase</h2>
      <Fields label="Pedir una clase" onSubmit={enviar}>
        <Textarea label="Qué quieres" maxLength={160} rows={3} placeholder="Reponer la de piano, en la tarde" value={que} onChange={(e) => setQue(e.target.value)} error={falta ? 'Cuéntanos qué necesitas.' : undefined} />
        <Input label="Qué día, si ya sabes" type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
      </Fields>
      <div className="k-actions"><Button busy={busy} onClick={enviar}>Enviar</Button></div>
    </div>
  );
}
