import { useState } from 'react';
import * as academia from './precios-datos.js';
import { Button, EmptyState, Fields, Input, List, Load, useAction, useLoad } from './kit/kit.jsx';
import { Icon, Sheet } from './kit/vivo.jsx';

/** Los precios de la academia. Si el dueño enciende la página pública, son los que ve cualquiera. */
export function Precios() {
  const planes = useLoad(academia.leerPlanes, []);
  /** `{}` es uno nuevo; con `id`, el que se cambia. */
  const [abierto, setAbierto] = useState(/** @type {any} */ (null));
  const { run, busy, toast } = useAction();
  const hacer = async (/** @type {() => Promise<any>} */ f) => {
    const bien = await run(async () => {
      const r = await f();
      return r?.undo ? { ...r, undo: async () => { await r.undo(); await planes.reload(); } } : r;
    });
    await planes.reload();
    if (bien) setAbierto(null);
  };
  return (
    <main className="per">
      <div className="cabeza"><h1>Precios</h1><div className="k-actions"><Button onClick={() => setAbierto({})}>Nuevo precio</Button></div></div>
      <Load from={planes} empty={<EmptyState title="Todavía no hay precios" description="Pon el primero: el nombre, el valor y qué incluye." action={<Button onClick={() => setAbierto({})}>Nuevo precio</Button>} />}>
        {(/** @type {any[]} */ filas) => (
          <List
            items={filas} title={(p) => `${p.data.nombre} · ${academia.enPesos(p.data.valor)}`} detail={(p) => p.data.detalle}
            action={(p) => <Button size="sm" variant="ghost" onClick={() => setAbierto(p)}>Cambiar</Button>}
          />
        )}
      </Load>
      <Sheet open={!!abierto} onClose={() => setAbierto(null)} label={abierto?.id ? 'Cambiar el precio' : 'Nuevo precio'}>
        {abierto && <Formulario key={abierto.id ?? 'nuevo'} plan={abierto.id ? abierto : null} busy={busy} hacer={hacer} />}
      </Sheet>
      {toast}
    </main>
  );
}

/** @param {{ plan: any, busy: boolean, hacer: (f: () => Promise<any>) => Promise<void> }} props */
function Formulario({ plan, busy, hacer }) {
  const [f, setF] = useState({ nombre: plan?.data.nombre ?? '', valor: plan ? String(plan.data.valor) : '', detalle: plan?.data.detalle ?? '' });
  const [falta, setFalta] = useState(false);
  const campo = (/** @type {keyof typeof f} */ k) => ({ value: f[k], onChange: (/** @type {import('react').ChangeEvent<HTMLInputElement>} */ e) => setF({ ...f, [k]: e.target.value }) });
  const valor = academia.valorDe(f.valor);
  const guardar = () => {
    const mal = !f.nombre.trim() || valor === null;
    setFalta(mal);
    if (!mal) hacer(async () => { await academia.guardarPlan({ nombre: f.nombre.trim(), valor: Number(valor), detalle: f.detalle.trim() }, plan); return 'Precio guardado.'; });
  };
  return (
    <div className="hoja">
      <h2>{plan ? 'Cambiar el precio' : 'Nuevo precio'}</h2>
      <Fields label="Precio" onSubmit={guardar}>
        <Input label="Nombre" maxLength={60} placeholder="Mensualidad" error={falta && !f.nombre.trim() ? 'Escribe el nombre.' : undefined} {...campo('nombre')} />
        <Input label="Valor en pesos" inputMode="numeric" placeholder="180.000" error={falta && valor === null ? 'Escribe solo el valor, por ejemplo 180.000.' : undefined} {...campo('valor')} />
        <Input label="Qué incluye" maxLength={160} placeholder="Cuatro clases al mes" {...campo('detalle')} />
      </Fields>
      <div className="k-actions">
        {plan && <Button variant="danger" busy={busy} onClick={() => hacer(async () => ({ done: 'Precio borrado.', undo: await academia.borrarPlan(plan) }))}><Icon name="trash" />Borrar</Button>}
        <Button busy={busy} onClick={guardar}>Guardar</Button>
      </div>
    </div>
  );
}
