import { useCallback, useEffect, useMemo, useState } from 'react';
import { CLASES, anotar, armar, filtrar, leer, leerClientes, porDia, resolver, sinTildes } from './novedades.js';

/** Qué decir cuando algo no sale. Lo que no está aquí se muestra con su código. */
const MENSAJES = {
  operation_not_granted: 'No tienes permiso para esto en Meteor. Puedes ver, pero no anotar.',
  quota_exceeded: 'La app llenó su cupo de registros. Cuéntaselo a quien la administra.',
  rate_limited: 'Vas muy rápido. Espera un momento.',
};
const decir = (e) => MENSAJES[e.code] ?? `No se pudo (${e.code}). Inténtalo otra vez.`;
const hora = (iso) => new Date(iso).toLocaleTimeString('es', { hour: 'numeric', minute: '2-digit' });
const VACIA = { clase: 'visita', texto: '', pendiente: false, cliente: null };

export function App() {
  const [fase, setFase] = useState('cargando');
  const [codigo, setCodigo] = useState('');
  const [registros, setRegistros] = useState(/** @type {import('./novedades.js').Registro[]} */ ([]));
  const [cursor, setCursor] = useState(/** @type {string | undefined} */ (undefined));
  const [clientes, setClientes] = useState(/** @type {Map<number, string> | null} */ (null));
  const [filtro, setFiltro] = useState({ busca: '', clase: '', soloPendientes: false });
  const [nueva, setNueva] = useState(/** @type {typeof VACIA & { cliente: number | null } | null} */ (null));
  const [aviso, setAviso] = useState('');
  const [ocupada, setOcupada] = useState(false);

  const cargar = useCallback(async () => {
    const r = await leer();
    setRegistros(r.registros);
    setCursor(r.cursor);
  }, []);

  const abrir = useCallback(async () => {
    setFase('cargando');
    // `ready` falla una sola vez y para siempre: reintentar no lo arregla.
    try {
      const { theme, language } = await window.meteor.ready;
      document.documentElement.dataset.tema = theme;
      document.documentElement.lang = language;
    } catch {
      setFase('sin-conexion');
      return;
    }
    try {
      await cargar();
      setFase('lista');
    } catch (e) {
      setCodigo(e.code);
      setFase('error');
      return;
    }
    // Los nombres llegan después: si no se pueden leer, la lista ya se ve.
    leerClientes().then(setClientes, () => setClientes(null));
  }, [cargar]);

  useEffect(() => {
    abrir();
  }, [abrir]);

  const novedades = useMemo(() => armar(registros), [registros]);
  const pendientes = novedades.filter((n) => n.estado === 'pendiente').length;
  const dias = porDia(filtrar(novedades, { ...filtro, nombres: clientes }));
  const filtrando = filtro.busca.trim() !== '' || filtro.clase !== '' || filtro.soloPendientes;

  /** Hace algo, dice cómo salió y vuelve a leer. */
  async function hacer(accion, listo) {
    setAviso('');
    setOcupada(true);
    try {
      await accion();
      setAviso(listo);
      await cargar();
      return true;
    } catch (e) {
      setAviso(decir(e));
      return false;
    } finally {
      setOcupada(false);
    }
  }

  async function guardar() {
    if (!nueva?.texto.trim()) return setAviso('Escribe qué pasó.');
    if (await hacer(() => anotar(nueva), 'Anotado.')) setNueva(null);
  }

  async function masViejas() {
    setOcupada(true);
    try {
      const r = await leer({ cursor });
      setRegistros((antes) => [...antes, ...r.registros]);
      setCursor(r.cursor);
    } catch (e) {
      setAviso(decir(e));
    } finally {
      setOcupada(false);
    }
  }

  if (fase === 'cargando') return <Pantalla><p className="suave">Cargando…</p></Pantalla>;
  if (fase === 'sin-conexion') return <Pantalla><p role="alert">No pudimos conectar con Meteor. Cierra la app y ábrela de nuevo desde Meteor.</p></Pantalla>;
  if (fase === 'error') {
    return (
      <Pantalla>
        <div role="alert" className="vacio">
          <p>{MENSAJES[codigo] ?? `No pudimos traer las novedades (${codigo}).`}</p>
          <button type="button" className="boton" onClick={abrir}>Reintentar</button>
        </div>
      </Pantalla>
    );
  }

  return (
    <Pantalla
      resumen={novedades.length === 0 ? '' : pendientes === 0 ? 'Todo resuelto' : `${pendientes} por resolver`}
      accion={!nueva && <button type="button" className="boton principal" onClick={() => { setAviso(''); setNueva(VACIA); }}>Anotar</button>}
    >
      {nueva && <Nueva nueva={nueva} cambiar={setNueva} clientes={clientes} guardar={guardar} cerrar={() => setNueva(null)} ocupada={ocupada} />}
      <p role="status" className="aviso">{aviso}</p>

      {novedades.length > 0 && (
        <div className="filtros">
          <input type="search" aria-label="Buscar" placeholder="Buscar por texto o cliente" value={filtro.busca} onChange={(e) => setFiltro({ ...filtro, busca: e.target.value })} />
          <div className="fichas" role="group" aria-label="Mostrar">
            <Ficha activa={!filtro.clase && !filtro.soloPendientes} onClick={() => setFiltro({ ...filtro, clase: '', soloPendientes: false })}>Todo</Ficha>
            <Ficha activa={filtro.soloPendientes} onClick={() => setFiltro({ ...filtro, soloPendientes: !filtro.soloPendientes })}>Por resolver</Ficha>
            {Object.entries(CLASES).map(([k, v]) => <Ficha key={k} activa={filtro.clase === k} onClick={() => setFiltro({ ...filtro, clase: filtro.clase === k ? '' : k })}>{v}</Ficha>)}
          </div>
        </div>
      )}

      {dias.map(({ dia, filas }) => (
        <section key={dia}>
          <h2>{dia}</h2>
          <ul>
            {filas.map((n) => (
              <li key={n.id} data-clase={n.clase} data-estado={n.estado ?? undefined}>
                <div className="linea">
                  <span className="clase">{CLASES[n.clase]}</span>
                  <time dateTime={n.cuando}>{hora(n.cuando)}</time>
                </div>
                <p>{n.texto}</p>
                {(n.cliente || n.estado) && (
                  <div className="linea">
                    <span className="suave">{n.cliente ? (clientes?.get(n.cliente) ?? `Contacto n.º ${n.cliente}`) : ''}</span>
                    {n.estado === 'pendiente' && <button type="button" className="boton" disabled={ocupada} onClick={() => hacer(() => resolver(n.id), 'Marcada como resuelta.')}>Resolver</button>}
                    {n.estado === 'resuelta' && <span className="resuelta">Resuelta</span>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {novedades.length === 0 && !nueva && (
        <div className="vacio">
          <p><strong>Todavía no hay novedades.</strong></p>
          <p className="suave">Anota la primera visita, entrega o novedad del equipo.</p>
        </div>
      )}
      {novedades.length > 0 && dias.length === 0 && filtrando && <p className="vacio suave">Nada coincide{cursor ? ' en lo que se ha cargado' : ''}.</p>}
      {cursor && <button type="button" className="boton ancho" disabled={ocupada} onClick={masViejas}>Cargar más antiguas</button>}
    </Pantalla>
  );
}

/** @param {{ resumen?: string, accion?: import('react').ReactNode, children: import('react').ReactNode }} props */
function Pantalla({ resumen, accion, children }) {
  return (
    <main>
      <header>
        <div>
          <h1>Novedades del equipo</h1>
          {resumen && <p className="suave">{resumen}</p>}
        </div>
        {accion}
      </header>
      {children}
    </main>
  );
}

/** @param {{ activa: boolean, onClick: () => void, children: import('react').ReactNode }} props */
function Ficha({ activa, onClick, children }) {
  return <button type="button" className="ficha" aria-pressed={activa} onClick={onClick}>{children}</button>;
}

/** También sirve un <form> con onSubmit; con `action` no manda nada. */
function Nueva({ nueva, cambiar, clientes, guardar, cerrar, ocupada }) {
  const [busca, setBusca] = useState('');
  const encontrados = busca.trim().length < 2 ? [] : [...(clientes ?? [])].filter(([, nombre]) => sinTildes(nombre).includes(sinTildes(busca.trim()))).slice(0, 5);
  return (
    <section className="nueva" aria-label="Nueva novedad">
      <div className="fichas" role="group" aria-label="Qué es">
        {Object.entries(CLASES).map(([k, v]) => <Ficha key={k} activa={nueva.clase === k} onClick={() => cambiar({ ...nueva, clase: k })}>{v}</Ficha>)}
      </div>
      <label>
        Qué pasó
        <textarea rows={3} maxLength={1000} value={nueva.texto} onChange={(e) => cambiar({ ...nueva, texto: e.target.value })} />
      </label>
      {clientes && clientes.size > 0 && (nueva.cliente ? (
        <div className="linea">
          <span>Cliente: <strong>{clientes.get(nueva.cliente)}</strong></span>
          <button type="button" className="boton" onClick={() => cambiar({ ...nueva, cliente: null })}>Quitar</button>
        </div>
      ) : (
        <div>
          <label>
            Cliente, si aplica
            <input value={busca} placeholder="Escribe su nombre" onChange={(e) => setBusca(e.target.value)} />
          </label>
          <div className="fichas">
            {encontrados.map(([id, nombre]) => <button key={id} type="button" className="ficha" onClick={() => { cambiar({ ...nueva, cliente: id }); setBusca(''); }}>{nombre}</button>)}
          </div>
        </div>
      ))}
      <label className="marca">
        <input type="checkbox" checked={nueva.pendiente} onChange={(e) => cambiar({ ...nueva, pendiente: e.target.checked })} />
        Falta resolver algo
      </label>
      <p className="suave">Lo que anotes lo ve todo el equipo y no se puede cambiar después.</p>
      <div className="linea">
        <button type="button" className="boton" onClick={cerrar}>Cancelar</button>
        <button type="button" className="boton principal" disabled={ocupada} onClick={guardar}>Guardar</button>
      </div>
    </section>
  );
}
