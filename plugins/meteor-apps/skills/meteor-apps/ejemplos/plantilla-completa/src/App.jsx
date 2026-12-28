import { useState } from 'react';
import { Badge, Button, EmptyState, Fields, formatDate, formatTime, Input, Load, Page, Platform, Table, useAction, useLoad } from './kit/kit.jsx';
import { marca } from './marca/marca.js'; // sale de marca.json
import { confirmar, listar, reservar } from './reservas.js';

const desdeHoy = () => new Date(new Date().setHours(0, 0, 0, 0)).toISOString();

export function App() {
  // Una pantalla más es una línea más: el menú se arma solo.
  return <Platform brand={marca} screens={[{ id: 'reservas', label: 'Reservas', view: <Reservas /> }]} />;
}

function Reservas() {
  const reservas = useLoad(() => listar({ desde: desdeHoy() }));
  const { run, busy, toast } = useAction();
  const [silla, setSilla] = useState('');
  const [inicio, setInicio] = useState('');
  const [faltan, setFaltan] = useState(false);

  /** Hace algo, dice cómo salió y vuelve a leer. */
  async function hacer(accion) {
    await run(accion);
    await reservas.reload();
  }

  function guardar() {
    const falta = !silla.trim() || !inicio;
    setFaltan(falta);
    if (falta) return run(async () => ({ problem: 'Escribe la silla y la hora.' }));
    return hacer(async () => {
      if (!(await reservar({ silla: silla.trim(), inicio: new Date(inicio).toISOString() }))) return { problem: 'Esa silla ya está tomada a esa hora.' };
      setSilla('');
      return 'Reserva guardada.';
    });
  }

  const traerMas = () =>
    run(async () => {
      const otra = await listar({ desde: desdeHoy(), cursor: reservas.data?.next_cursor });
      reservas.setData((antes) => ({ ...otra, data: [...antes.data, ...otra.data] }));
    });

  return (
    <Page title="Reservas">
      <Fields label="Nueva reserva" onSubmit={guardar}>
        <Input label="Silla" maxLength={40} value={silla} onChange={(e) => setSilla(e.target.value)} error={faltan && !silla.trim() ? 'Escribe la silla.' : undefined} />
        <Input label="Hora" type="datetime-local" value={inicio} onChange={(e) => setInicio(e.target.value)} error={faltan && !inicio ? 'Elige la hora.' : undefined} />
        <Button busy={busy} onClick={guardar}>Reservar</Button>
      </Fields>

      <Load from={reservas} empty={<EmptyState title="No hay reservas desde hoy" description="Guarda la primera con los campos de arriba." />}>
        {(pagina) => (
          <Table
            caption="Reservas desde hoy"
            rows={pagina.data}
            columns={[
              { key: 'silla', header: 'Silla' },
              { key: 'inicio', header: 'Hora', render: (r) => `${formatDate(r.data.inicio)}, ${formatTime(r.data.inicio)}` },
              { key: 'estado', header: 'Estado', render: (r) => (r.data.estado === 'confirmada' ? <Badge variant="success">Confirmada</Badge> : <Badge>Pendiente</Badge>) },
              {
                key: 'accion', header: '', align: 'right',
                render: (r) => r.data.estado === 'pendiente' && (
                  <Button size="sm" variant="secondary" disabled={busy} onClick={() => hacer(async () => (await confirmar(r), 'Confirmada. Ya sale el aviso.'))}>Confirmar</Button>
                ),
              },
            ]}
            onMore={pagina.next_cursor ? traerMas : undefined}
          />
        )}
      </Load>
      {toast}
    </Page>
  );
}
