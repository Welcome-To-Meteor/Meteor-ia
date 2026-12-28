import { useCallback, useEffect, useState } from 'react';
import './gastos.css';
import { anotar, leerValor, pendientes, resumen, revisar } from './gastos.js';

/** Qué decir cuando algo no sale. Lo que no está aquí se muestra con su código. */
const MENSAJES = {
  operation_not_granted: 'No se puede guardar desde esta cuenta, o no tienes permiso en Meteor.',
  version_conflict: 'Otra persona ya cambió este gasto. Lo volvimos a leer.',
  rate_limited: 'Vas muy rápido. Espera un momento.',
  file_too_large: 'El recibo pesa más de 10 MB.',
  file_type_not_allowed: 'Sube una foto o un PDF.',
  not_available: 'Esta cuenta todavía no admite archivos. Anota el gasto sin el recibo.',
};
/** Con estos no se sabe si alcanzó a guardar: no se ofrece repetir sin mirar la lista. */
const EN_DUDA = new Set(['network_error', 'timeout', 'unexpected_response']);
const NOMBRES = { transporte: 'Transporte', comida: 'Comida', insumos: 'Insumos', otro: 'Otro' };
const mensaje = (e) => MENSAJES[e.code] ?? `No se pudo (${e.code}).`;
const plata = (n) => n.toLocaleString('es-CO');
/** AAAA-MM-DD, en la hora de este aparato. */
const hoy = () => new Date().toLocaleDateString('en-CA');
const VACIO = { concepto: '', valor: '', categoria: /** @type {import('./meteor').Gasto['data']['categoria']} */ ('transporte'), recibo: /** @type {{ ref: string, name: string } | null} */ (null) };

export function App() {
  const [estado, setEstado] = useState(/** @type {{ fase: string, filas: import('./meteor').Gasto[], cursor?: string, codigo?: string }} */ ({ fase: 'cargando', filas: [] }));
  const [suma, setSuma] = useState(/** @type {Awaited<ReturnType<typeof resumen>> | null} */ (null));
  const [nuevo, setNuevo] = useState(VACIO);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    // `ready` falla una sola vez y para siempre: reintentar no lo arregla.
    try {
      const { theme, language } = await window.meteor.ready;
      document.documentElement.dataset.tema = theme;
      document.documentElement.lang = language;
    } catch {
      setEstado({ fase: 'sin-conexion', filas: [] });
      return;
    }
    try {
      const [{ data, next_cursor: cursor }, total] = await Promise.all([pendientes(), resumen()]);
      setSuma(total);
      setEstado({ fase: 'listo', filas: data, cursor });
    } catch (e) {
      setEstado({ fase: 'error', filas: [], codigo: e.code });
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  /** Una cosa a la vez: dos toques seguidos no anotan dos gastos. */
  async function hacer(accion) {
    if (ocupado) return;
    setOcupado(true);
    setAviso('');
    try {
      setAviso(await accion());
    } catch (e) {
      if (e.code !== 'cancelled') setAviso(mensaje(e));
    }
    setOcupado(false);
  }

  const guardar = () =>
    hacer(async () => {
      const valor = leerValor(nuevo.valor);
      if (!nuevo.concepto.trim()) return 'Escribe en qué se gastó.';
      if (valor === null) return 'Escribe el valor en números, sin centavos.';
      try {
        await anotar({ concepto: nuevo.concepto.trim(), valor, categoria: nuevo.categoria, fecha: hoy(), recibo: nuevo.recibo?.ref });
      } catch (e) {
        if (!EN_DUDA.has(e.code)) throw e;
        await cargar();
        return 'Se cortó la conexión y el gasto pudo quedar anotado. Búscalo en la lista antes de anotarlo otra vez.';
      }
      setNuevo(VACIO);
      await cargar();
      return 'Gasto anotado.';
    });

  const escogerRecibo = () =>
    hacer(async () => {
      const { ref, name } = await window.meteor.files.pick({ accept: ['image/*', 'application/pdf'] });
      setNuevo((n) => ({ ...n, recibo: { ref, name } }));
      return 'Recibo listo.';
    });

  const marcar = (gasto) =>
    hacer(async () => {
      try {
        await revisar(gasto);
      } finally {
        await cargar();
      }
      return 'Marcado como revisado.';
    });

  const masFilas = () =>
    hacer(async () => {
      const { data, next_cursor: cursor } = await pendientes(estado.cursor);
      setEstado((e) => ({ ...e, filas: [...e.filas, ...data], cursor }));
      return '';
    });

  return (
    <main>
      <h1>Caja menor</h1>
      {/* También sirve un <form> con onSubmit; con `action` no manda nada. */}
      <div className="nueva">
        <label>
          En qué se gastó
          <input value={nuevo.concepto} maxLength={120} onChange={(e) => setNuevo({ ...nuevo, concepto: e.target.value })} />
        </label>
        <label>
          Valor
          <input value={nuevo.valor} inputMode="numeric" onChange={(e) => setNuevo({ ...nuevo, valor: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && guardar()} />
        </label>
        <label>
          Categoría
          <select value={nuevo.categoria} onChange={(e) => setNuevo({ ...nuevo, categoria: /** @type {typeof VACIO.categoria} */ (e.target.value) })}>
            {Object.entries(NOMBRES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={escogerRecibo} disabled={ocupado}>
          {nuevo.recibo ? `Recibo: ${nuevo.recibo.name}` : 'Agregar recibo'}
        </button>
        <button type="button" onClick={guardar} disabled={ocupado}>
          Anotar
        </button>
      </div>
      <p role="status">{aviso}</p>

      {estado.fase === 'cargando' && <p>Cargando…</p>}
      {estado.fase === 'sin-conexion' && <p role="alert">No pudimos conectar con Meteor. Cierra la app y ábrela de nuevo desde Meteor.</p>}
      {estado.fase === 'error' && (
        <div role="alert">
          <p>{MENSAJES[estado.codigo ?? ''] ?? `No pudimos traer los gastos (${estado.codigo}).`}</p>
          <button type="button" onClick={cargar}>
            Reintentar
          </button>
        </div>
      )}
      {estado.fase === 'listo' && estado.filas.length === 0 && <p>No hay gastos por revisar.</p>}
      {estado.fase === 'listo' && estado.filas.length > 0 && suma && (
        <section>
          <h2>Por revisar: {plata(suma.total)}</h2>
          <p>{suma.porCategoria.map((g) => `${NOMBRES[g.categoria] ?? g.categoria}: ${plata(g.valor)}`).join(' · ')}</p>
        </section>
      )}
      <ul>
        {estado.filas.map((g) => (
          <li key={g.id}>
            <span>
              <strong>{g.data.concepto}</strong>
              <br />
              {plata(g.data.valor)} · {NOMBRES[g.data.categoria]} · {g.data.fecha}
              {g.data.recibo ? ' · con recibo' : ''}
            </span>
            <button type="button" onClick={() => marcar(g)} disabled={ocupado}>
              Marcar revisado
            </button>
          </li>
        ))}
      </ul>
      {estado.cursor && (
        <button type="button" onClick={masFilas} disabled={ocupado}>
          Cargar más
        </button>
      )}
    </main>
  );
}
