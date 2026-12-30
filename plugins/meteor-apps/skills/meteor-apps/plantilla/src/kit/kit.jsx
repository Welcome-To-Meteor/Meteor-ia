/**
 * Las piezas para armar pantallas. Cómo se usa cada una, con un ejemplo: GUIA.md, en esta carpeta.
 * Las que tienen personas, movimiento y gestos están en vivo.jsx. No las cambies: lo tuyo va aparte.
 * @import { ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes } from 'react'
 */
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './kit.css';

/** Admite cualquier texto para que `const TONOS = { pagada: 'success' }` no pida tipos. @typedef {'neutral' | 'brand' | 'success' | 'danger' | 'info' | (string & {})} Tone */

const cx = (/** @type {(string | false | null | undefined)[]} */ ...c) => c.filter(Boolean).join(' ');

/* ---------- Textos del kit y fechas, en el idioma que dice Meteor ---------- */

const TEXTOS = {
  es: {
    cargando: 'Cargando…', menu: 'Menú', reintentar: 'Reintentar', cancelar: 'Cancelar', confirmar: 'Confirmar', cerrar: 'Cerrar', deshacer: 'Deshacer', mas: 'Cargar más', ordenar: 'Ordenar por', sinOrden: 'Sin ordenar', buscar: 'Escribe para buscar',
    nada: 'Nada con ese nombre', de: 'de', a: 'a', menosDe: 'menos de', oMas: 'o más', sinDato: 'sin ese dato', cadaPunto: 'Cada punto son', tocaTramo: 'Toca una columna para ver cuáles son.', vacio: 'Todavía no hay nada aquí', nadaEseDia: 'Nada para este día', anterior: 'Mes anterior', siguiente: 'Mes siguiente', hoy: 'Hoy', eventos: 'en la agenda', acciones: 'Acciones', error: 'No pudimos traer los datos',
    timeout: 'No pudimos conectar con Meteor. Cierra la app y ábrela de nuevo desde Meteor.', network_error: 'No hay conexión. Revisa tu internet e inténtalo de nuevo.', guardarSinRed: 'No hay conexión. Si estabas guardando, mira si quedó antes de repetirlo.', subscription_required: 'Tu cuenta no puede usar la app por ahora. Meteor te explica por qué.', operation_not_granted: 'Esta acción no está disponible para ti en Meteor.',
    version_conflict: 'Otra persona lo cambió antes. Míralo de nuevo y vuelve a intentarlo.', key_taken: 'Otra persona lo guardó primero.', rate_limited: 'Vas muy rápido. Espera un momento.', quota_exceeded: 'La app llenó su espacio en esta cuenta.',
    record_invalid: 'Revisa los datos: hay un campo que no sirve así.', flow_not_linked: 'Quien administra las apps tiene que enlazar este flujo en Meteor.',
    action_not_linked: 'Quien administra las apps tiene que escoger en Meteor con qué se hace esto.', permission_required: 'No tienes permiso en Meteor para hacer esto.', actions_quota_exceeded: 'Se llegó al límite de lo que se puede pedir por ahora.', slot_unavailable: 'Esa hora se acaba de ocupar. Escoge otra.',
    idempotency_key_reused: 'Eso ya se había pedido con otros datos. Ciérralo y vuelve a empezar.', no_approver: 'No hay quién pueda aprobarlo. Quien administra las apps lo escoge en Meteor.', no_recipients: 'No hay a quién avisarle. Quien administra las apps lo escoge en Meteor.', slot_in_past: 'Esa hora ya pasó. Escoge otra.', calendar_unavailable: 'No pudimos revisar el calendario. Inténtalo de nuevo en un momento.', contact_not_allowed: 'Con ese cliente no se puede hacer esto. Alguien del equipo lo revisa en Meteor.', contact_bookings_limit: 'Ese cliente ya tiene muchas citas por venir. Si necesita otra, agéndala en Meteor.', input_invalid: 'Revisa los datos: hay uno que no sirve así.',
    outcome_unknown: 'No sabemos si alcanzó a quedar. Revísalo en Meteor antes de repetirlo.', otro: 'Algo salió mal. Inténtalo de nuevo.',
  },
  en: {
    cargando: 'Loading…', menu: 'Menu', reintentar: 'Try again', cancelar: 'Cancel', confirmar: 'Confirm', cerrar: 'Close', deshacer: 'Undo', mas: 'Load more', ordenar: 'Sort by', sinOrden: 'Not sorted', buscar: 'Type to search',
    nada: 'Nothing with that name', de: 'of', a: 'to', menosDe: 'under', oMas: 'or more', sinDato: 'without that value', cadaPunto: 'Each dot is', tocaTramo: 'Tap a column to see which ones.', vacio: 'Nothing here yet', nadaEseDia: 'Nothing on this day', anterior: 'Previous month', siguiente: 'Next month', hoy: 'Today', eventos: 'scheduled', acciones: 'Actions', error: 'We could not load the data',
    timeout: 'We could not connect to Meteor. Close the app and open it again from Meteor.', network_error: 'No connection. Check your internet and try again.', guardarSinRed: 'No connection. If you were saving, check whether it was saved before repeating it.', subscription_required: 'Your account cannot use the app for now. Meteor explains why.', operation_not_granted: 'This action is not available to you in Meteor.',
    version_conflict: 'Someone else changed it first. Look again and retry.', key_taken: 'Someone else saved it first.', rate_limited: 'Too fast. Wait a moment.', quota_exceeded: 'The app ran out of space in this account.',
    record_invalid: 'Check the data: one field is not valid.', flow_not_linked: 'Whoever manages the apps has to link this flow in Meteor.',
    action_not_linked: 'Whoever manages the apps has to choose in Meteor how this is done.', permission_required: 'You do not have permission in Meteor to do this.', actions_quota_exceeded: 'The limit of what can be requested was reached for now.', slot_unavailable: 'That time was just taken. Pick another one.',
    idempotency_key_reused: 'That was already requested with other data. Close this and start again.', no_approver: 'There is nobody who can approve it. Whoever manages the apps chooses them in Meteor.', no_recipients: 'There is nobody to notify. Whoever manages the apps chooses them in Meteor.', slot_in_past: 'That time has already passed. Pick another one.', calendar_unavailable: 'We could not check the calendar. Try again in a moment.', contact_not_allowed: 'This cannot be done with that customer. Someone on the team can check in Meteor.', contact_bookings_limit: 'That customer already has many upcoming bookings. If they need another, book it in Meteor.', input_invalid: 'Check the data: one of the values is not valid.',
    outcome_unknown: 'We cannot tell whether it went through. Check in Meteor before repeating it.', otro: 'Something went wrong. Try again.',
  },
};
const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'es');
const t = (/** @type {keyof typeof TEXTOS.es} */ k) => TEXTOS[lang()][k];

/** Qué decirle a la persona cuando algo falla. @param {any} e el error de `meteor` */
export function errorText(e) {
  const code = IGUAL_QUE[e?.code] ?? e?.code;
  if (Object.hasOwn(TEXTOS.es, code ?? '')) return t(/** @type {keyof typeof TEXTOS.es} */ (code));
  return code ? `${t('otro')} (${code})` : t('otro');
}
/** @type {Record<string, string>} */
const IGUAL_QUE = { unavailable: 'timeout', payment_processing: 'subscription_required', account_suspended: 'subscription_required', app_read_only: 'subscription_required' };
/** Con estos, repetir da lo mismo. */
const SIN_REINTENTO = new Set(['timeout', 'operation_not_granted', 'quota_exceeded', 'flow_not_linked', 'action_not_linked', 'permission_required', 'actions_quota_exceeded', 'idempotency_key_reused', 'no_approver', 'no_recipients', 'slot_in_past', 'contact_not_allowed', 'contact_bookings_limit', 'subscription_required', ...Object.keys(IGUAL_QUE)]);

const SOLO_DIA = /^\d{4}-\d{2}-\d{2}$/;
const dos = (/** @type {number} */ n) => String(n).padStart(2, '0');
/** El día en el aparato de la persona, `AAAA-MM-DD`. Un `AAAA-MM-DD` se queda igual. @param {string | number | Date} v */
export function dayOf(v) {
  if (typeof v === 'string' && SOLO_DIA.test(v)) return v;
  const d = new Date(v);
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}
const sinFecha = (/** @type {any} */ v) => v === null || v === undefined || v === '' || Number.isNaN(new Date(v).getTime());
const enFecha = (/** @type {string} */ dia) => new Date(`${dia}T00:00:00`);
/** «24 dic 2026»; vacío si no hay fecha. @param {string | number | Date | null | undefined} v @param {Intl.DateTimeFormatOptions} [o] */
export const formatDate = (v, o = { day: 'numeric', month: 'short', year: 'numeric' }) => (sinFecha(v) ? '' : enFecha(dayOf(/** @type {string} */ (v))).toLocaleDateString(lang(), o));
/** «3:30 p. m.», igual que las páginas de Meteor; vacío si no hay fecha. @param {string | number | Date | null | undefined} v */
export const formatTime = (v) => (sinFecha(v) ? '' : new Date(/** @type {string} */ (v)).toLocaleTimeString(lang() === 'en' ? 'en' : 'es-CO', { hour: 'numeric', minute: '2-digit' }));

/* ---------- La plataforma, la página y la carga ---------- */

/** Espera a Meteor y pone su tema y su idioma: `cargando`, `lista` o `sin-conexion`. Pide datos solo cuando esté `lista`. */
export function useMeteor(yaEsta = false) {
  const [fase, setFase] = useState(yaEsta ? 'lista' : 'cargando');
  useEffect(() => {
    if (yaEsta) return;
    // Sin el kit de Meteor no hay `window.meteor`: se explica, no queda en blanco.
    (window.meteor?.ready ?? Promise.reject()).then(
      ({ theme, language }) => {
        document.documentElement.dataset.tema = theme;
        document.documentElement.lang = language;
        setFase('lista');
      },
      () => setFase('sin-conexion'),
    );
  }, [yaEsta]);
  return fase;
}
const Conectada = createContext(false);

/** @typedef {{ id: string, label: string, icon?: ReactNode, view: ReactNode }} Screen */

/**
 * La plataforma entera: marca, menú y la pantalla de la dirección (`#clases`). Con una sola pantalla no hace falta: basta `Page`.
 * @param {{ brand: { nombre: string, logo: string | null, logoOscuro: string | null }, screens: Screen[] }} props
 */
export function Platform({ brand, screens }) {
  const fase = useMeteor(false);
  const leer = () => window.location.hash.slice(1).split('/')[0];
  const [ruta, setRuta] = useState(leer);
  useEffect(() => {
    const cambio = () => setRuta(leer());
    window.addEventListener('hashchange', cambio);
    return () => window.removeEventListener('hashchange', cambio);
  }, []);
  const actual = screens.find((s) => s.id === ruta) ?? screens[0];
  return (
    <div className="k-shell">
      <header className="k-side">
        <div className="k-brand">
          {brand.logoOscuro && <img className="k-logo-dark" src={brand.logoOscuro} alt={brand.nombre} />}
          {brand.logo ? <img className="k-logo-light" src={brand.logo} alt={brand.nombre} /> : brand.nombre}
        </div>
        {screens.length > 1 && <nav className="k-nav" aria-label={t('menu')}>
          {screens.map((s) => <button key={s.id} type="button" aria-current={s === actual ? 'page' : undefined} onClick={() => { window.location.hash = s.id; }}>{s.icon}{s.label}</button>)}
        </nav>}
      </header>
      <div className="k-main" key={actual.id}>
        {fase === 'lista' && <Conectada.Provider value>{actual.view}</Conectada.Provider>}
        {fase === 'cargando' && <div className="k-page"><Loading /></div>}
        {fase === 'sin-conexion' && <div className="k-page"><Banner tone="danger">{t('timeout')}</Banner></div>}
      </div>
    </div>
  );
}

/**
 * Una pantalla: título, acciones y contenido. Sola, espera a Meteor antes de pintar `children`; dentro de `Platform` ya está.
 * @param {{ title: string, actions?: ReactNode, children?: ReactNode }} props
 */
export function Page({ title, actions, children }) {
  const fase = useMeteor(useContext(Conectada));
  return (
    <main className="k-page">
      <header className="k-head">
        <h1>{title}</h1>
        {fase === 'lista' && actions && <div className="k-actions">{actions}</div>}
      </header>
      {fase === 'cargando' && <Loading />}
      {fase === 'sin-conexion' && <Banner tone="danger">{t('timeout')}</Banner>}
      {fase === 'lista' && children}
    </main>
  );
}

/**
 * Trae algo al abrir y cada vez que cambia algo de `deps`: pon ahí lo que use `traer` (un filtro, el mes).
 * `reload` deja lo que había mientras lee, y también si falla. Si cambia `deps` empieza de cero: lo de antes respondía otra pregunta.
 * @template T
 * @param {() => Promise<T>} traer
 * @param {unknown[]} [deps]
 */
export function useLoad(traer, deps = []) {
  const [estado, setEstado] = useState(/** @type {{ data?: T, error?: any, loading: boolean }} */ ({ loading: true }));
  const turno = useRef(0);
  const actual = useRef(traer);
  actual.current = traer;
  const reload = useCallback(async () => {
    const mio = (turno.current += 1);
    setEstado((e) => ({ ...e, loading: true }));
    try {
      const data = await actual.current();
      if (mio === turno.current) setEstado({ data, loading: false });
    } catch (error) {
      if (mio === turno.current) setEstado((e) => ({ ...e, error, loading: false }));
    }
  }, deps);
  useEffect(() => {
    setEstado({ loading: true });
    reload();
    return () => void (turno.current += 1);
  }, [reload]);
  /** Cambia lo que ya está en pantalla, por ejemplo para sumar otra página. */
  const vigente = useRef(reload);
  vigente.current = reload;
  // Una página pedida con el filtro anterior llega tarde y no se suma a la lista nueva.
  const setData = useCallback((/** @type {(antes: T) => T} */ f) => {
    if (vigente.current === reload) setEstado((e) => (e.data === undefined ? e : { ...e, data: f(e.data) }));
  }, [reload]);
  return { ...estado, reload, setData };
}

/**
 * Cargando, error, vacío o los datos: una sola cosa a la vez.
 * @template T
 * @param {{ from: { data?: T, error?: any, loading: boolean, reload: () => void }, empty?: ReactNode, isEmpty?: (data: T) => boolean, children: (data: T) => ReactNode }} props
 */
export function Load({ from, empty, isEmpty, children }) {
  if (from.data === undefined) return from.error && !from.loading ? <ErrorState error={from.error} onRetry={from.reload} /> : <Loading />;
  /** @type {any} */
  const d = from.data;
  const filas = Array.isArray(d) ? d : d?.data;
  // Una página puede venir vacía y tener más: ahí no se dice que no hay nada.
  const vacio = isEmpty ? isEmpty(from.data) : Array.isArray(filas) && filas.length === 0 && !d.next_cursor;
  return (
    <>
      {from.error && <Banner tone="danger" title={t('error')} action={!SIN_REINTENTO.has(from.error.code) && <Button size="sm" variant="secondary" busy={from.loading} onClick={from.reload}>{t('reintentar')}</Button>}>{errorText(from.error)}</Banner>}
      {vacio ? (empty ?? <EmptyState title={t('vacio')} />) : children(from.data)}
    </>
  );
}

/** @param {{ lines?: number }} props */
export function Loading({ lines = 3 }) {
  return (
    <div className="k-loading" role="status" aria-busy="true" aria-label={t('cargando')}>
      {Array.from({ length: lines }, (_, i) => <span key={i} className="m-skeleton" />)}
    </div>
  );
}

/** @param {{ title: string, description?: ReactNode, action?: ReactNode, compact?: boolean }} props */
export function EmptyState({ title, description, action, compact }) {
  return (
    <div className={cx('m-empty', compact && 'm-empty-compact')}>
      <div className="m-empty-title">{title}</div>
      {description && <p className="m-empty-desc">{description}</p>}
      {action && <div className="m-empty-action">{action}</div>}
    </div>
  );
}

/** @param {{ error: any, title?: string, onRetry?: () => void }} props */
export function ErrorState({ error, title, onRetry }) {
  const reintentar = onRetry && !SIN_REINTENTO.has(error?.code) && <Button variant="secondary" onClick={onRetry}>{t('reintentar')}</Button>;
  return (
    <div role="alert">
      <EmptyState title={title ?? t('error')} description={errorText(error)} action={reintentar || undefined} />
    </div>
  );
}

/* ---------- Acciones y campos ---------- */

/** @param {ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger', size?: 'sm' | 'md', icon?: boolean, busy?: boolean }} props */
export function Button({ variant = 'primary', size = 'md', icon, busy, className, disabled, ...props }) {
  return <button type="button" {...props} disabled={disabled || busy} aria-busy={busy || undefined} className={cx('m-btn', `m-btn-${variant}`, size === 'sm' && 'm-btn-sm', icon && 'm-btn-icon', className)} />;
}

/**
 * Campos en fila. Con `onSubmit`, Enter en un campo de una línea envía: el marco bloquea el formulario del navegador.
 * @param {{ label?: string, onSubmit?: () => void, children?: ReactNode }} props
 */
export function Fields({ label, onSubmit, children }) {
  const tecla = (/** @type {import('react').KeyboardEvent} */ e) => {
    const el = /** @type {HTMLElement} */ (e.target);
    if (e.key !== 'Enter' || e.defaultPrevented || e.nativeEvent.isComposing || el.tagName !== 'INPUT') return;
    onSubmit?.();
  };
  return <div className="k-fields" role="group" aria-label={label} onKeyDown={onSubmit && tecla}>{children}</div>;
}

/** Etiqueta, control y ayuda o error, unidos para quien usa lector de pantalla. */
function useCampo(/** @type {{ label?: string, hint?: string, error?: string, id?: string }} */ { label, hint, error, id }) {
  const propio = useId();
  const campo = id ?? propio;
  const nota = error ?? hint;
  const aria = { id: campo, 'aria-invalid': error ? true : undefined, 'aria-describedby': nota ? `${campo}-nota` : undefined };
  /** @param {ReactNode} control */
  const envolver = (control) => (
    <div className="m-form-group">
      {label && <label className="m-form-label" id={`${campo}-nombre`} htmlFor={campo}>{label}</label>}
      {control}
      {nota && <span id={`${campo}-nota`} className={error ? 'm-form-error' : 'm-form-hint'}>{nota}</span>}
    </div>
  );
  return { aria, envolver, clase: cx('m-input', error && 'is-error') };
}

/** Texto, número, fecha u hora, según `type`. @param {InputHTMLAttributes<HTMLInputElement> & { label?: string, hint?: string, error?: string }} props */
export function Input({ label, hint, error, id, ...props }) {
  const { aria, envolver, clase } = useCampo({ label, hint, error, id });
  return envolver(<input {...props} {...aria} className={clase} />);
}

/** @param {TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string, hint?: string, error?: string }} props */
export function Textarea({ label, hint, error, id, ...props }) {
  const { aria, envolver, clase } = useCampo({ label, hint, error, id });
  return envolver(<textarea rows={3} {...props} {...aria} className={clase} />);
}

/** @param {{ label: string, checked: boolean, onChange: (checked: boolean) => void, disabled?: boolean }} props */
export function Checkbox({ label, checked, onChange, disabled }) {
  return <label className="k-check"><input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /> {label}</label>;
}

/** @typedef {{ value: string, label: string }} Option */
/** @typedef {{ label?: string, hint?: string, error?: string, id?: string, value: string, onChange: (value: string) => void, options: Option[], placeholder?: string, disabled?: boolean }} SelectProps */

/** Elegir uno de una lista. Con más de cinco opciones trae buscador, como en Meteor. @param {SelectProps} props */
export function Select(props) {
  if (props.options.length <= 5) return <Corta {...props} />;
  // Con `placeholder` se puede volver a «ninguna», igual que en la lista corta.
  return <ConBuscador {...props} options={props.placeholder ? [{ value: '', label: props.placeholder }, ...props.options] : props.options} />;
}

/** @param {SelectProps} props */
function Corta({ value, onChange, options, placeholder, disabled, ...campo }) {
  const { aria, envolver, clase } = useCampo(campo);
  return envolver(
    <select {...aria} className={clase} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      {(placeholder || !options.some((o) => o.value === value)) && <option value="">{placeholder ?? ''}</option>}
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>,
  );
}

const sinTildes = (/** @type {string} */ s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** @param {SelectProps} props */
function ConBuscador({ value, onChange, options, placeholder, disabled, ...campo }) {
  const { aria, envolver, clase } = useCampo(campo);
  const [abierta, setAbierta] = useState(false);
  const [texto, setTexto] = useState('');
  const [activa, setActiva] = useState(0);
  const elegida = options.find((o) => o.value === value);
  const visibles = abierta && texto ? options.filter((o) => sinTildes(o.label).includes(sinTildes(texto))) : options;
  const lista = `${aria.id}-lista`;
  const abrir = () => {
    if (abierta) return;
    setTexto('');
    setActiva(Math.max(0, options.findIndex((o) => o.value === value)));
    setAbierta(true);
  };
  const elegir = (/** @type {Option} */ o) => {
    onChange(o.value);
    setAbierta(false);
  };
  useEffect(() => {
    if (abierta) document.getElementById(`${lista}-${activa}`)?.scrollIntoView({ block: 'nearest' });
  }, [abierta, activa, lista]);
  const tecla = (/** @type {import('react').KeyboardEvent} */ e) => {
    const paso = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (paso) {
      e.preventDefault();
      if (!abierta) abrir();
      else if (visibles.length > 0) setActiva((activa + paso + visibles.length) % visibles.length);
    } else if (e.key === 'Enter' && abierta) {
      e.preventDefault();
      if (visibles[activa]) elegir(visibles[activa]);
    } else if (e.key === 'Escape' && abierta) {
      e.stopPropagation();
      setAbierta(false);
    }
  };
  return envolver(
    <div className="k-combo">
      <input
        {...aria} className={clase} role="combobox" autoComplete="off" disabled={disabled} aria-expanded={abierta} aria-controls={abierta ? lista : undefined} aria-autocomplete="list"
        aria-activedescendant={abierta && visibles[activa] ? `${lista}-${activa}` : undefined}
        placeholder={abierta ? (elegida?.label ?? t('buscar')) : (placeholder ?? t('buscar'))} value={abierta ? texto : (elegida?.label ?? '')}
        onFocus={abrir} onClick={abrir} onBlur={() => setAbierta(false)} onKeyDown={tecla}
        onChange={(e) => {
          // Cerrada muestra lo elegido: lo que se teclea encima empieza una búsqueda nueva.
          const v = e.target.value;
          const antes = elegida?.label ?? '';
          setTexto(abierta || !v.startsWith(antes) ? v : v.slice(antes.length));
          setAbierta(true);
          setActiva(0);
        }}
      />
      {abierta && (
        // Sin perder el foco del campo al tocar la lista.
        <ul className="k-options" id={lista} role="listbox" aria-label={campo.label} onMouseDown={(e) => e.preventDefault()}>
          {visibles.map((o, i) => <li key={o.value} id={`${lista}-${i}`} role="option" aria-selected={o.value === value} className={cx('k-option', i === activa && 'is-active')} onClick={() => elegir(o)}>{o.label}</li>)}
          {visibles.length === 0 && <li className="k-option-none" role="presentation">{t('nada')}</li>}
        </ul>
      )}
    </div>,
  );
}

/* ---------- Mostrar datos ---------- */

/** @param {{ variant?: Tone, children?: ReactNode }} props */
export function Badge({ variant = 'neutral', children }) {
  return <span className={`m-badge m-badge-${variant}`}>{children}</span>;
}

/** @param {{ title?: string, children?: ReactNode }} props */
export function Card({ title, children }) {
  return <section className="m-card">{title && <h2>{title}</h2>}{children}</section>;
}

/** Las cifras van juntas, en fila. @param {{ children?: ReactNode }} props */
export function Stats({ children }) {
  return <div className="k-stats">{children}</div>;
}

/** Una cifra. Sin `value` muestra «—»: no pongas cero mientras carga. @param {{ label: string, value?: ReactNode, hint?: ReactNode }} props */
export function StatCard({ label, value, hint }) {
  return (
    <div className="m-statcard">
      <div className="m-statcard-label">{label}</div>
      <div className="m-statcard-value">{value ?? '—'}</div>
      {hint && <div className="m-statcard-hint">{hint}</div>}
    </div>
  );
}

const comparador = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });
/** React no pinta una fecha: sin `render`, la tabla la escribe. */
const pintable = (/** @type {any} */ v) => (v instanceof Date ? formatDate(v) : v);
const sinValor = (/** @type {any} */ v) => v === null || v === undefined || v === '';
/** Menor a mayor; lo que no tiene valor, siempre al final. */
function ordenar(/** @type {any[]} */ filas, /** @type {(f: any) => any} */ valor, /** @type {'asc' | 'desc'} */ dir) {
  const signo = dir === 'desc' ? -1 : 1;
  return [...filas].sort((x, y) => {
    const [a, b] = [valor(x), valor(y)];
    if (sinValor(a) || sinValor(b)) return Number(sinValor(a)) - Number(sinValor(b));
    return signo * ((typeof a === 'number' && typeof b === 'number') || (a instanceof Date && b instanceof Date) ? Number(a) - Number(b) : comparador.compare(String(a), String(b)));
  });
}

/** @typedef {{ key: string, dir: 'asc' | 'desc' }} Sort */
/**
 * @template T
 * @typedef {{ key: string, header: string, align?: 'left' | 'right' | 'center' | (string & {}), render?: (row: T) => ReactNode, value?: (row: T) => any, sortable?: boolean }} Column
 */

/**
 * Tabla que se ordena por el encabezado y en el celular se vuelve lista. La primera columna es el título de cada fila.
 * Sirve con registros de Meteor tal cual: `key` se busca en `data` y, si no está, en la fila.
 * Con `onMore` faltan filas por traer: ordena solo si pasas `onSort`, y el orden se lo pides a Meteor.
 * @template T
 * @param {{ caption: string, columns: Column<T>[], rows: T[], getRowKey?: (row: T) => string | number, empty?: ReactNode, sort?: Sort, onSort?: (sort: Sort) => void, onMore?: () => Promise<unknown> | void }} props
 */
export function Table({ caption, columns, rows, getRowKey, empty, sort, onSort, onMore }) {
  const [propio, setPropio] = useState(/** @type {Sort | undefined} */ (undefined));
  const [trayendo, setTrayendo] = useState(false);
  const orden = onSort ? sort : onMore ? undefined : (propio ?? sort);
  const cambiar = onSort ?? (onMore ? undefined : setPropio);
  const valorDe = (/** @type {Column<T>} */ c, /** @type {any} */ f) => (c.value ? c.value(f) : f.data && Object.hasOwn(f.data, c.key) ? f.data[c.key] : f[c.key]);
  const columna = columns.find((c) => c.key === orden?.key);
  const filas = orden && columna && !onSort ? ordenar(rows, (f) => valorDe(columna, f), orden.dir) : rows;
  const ordenables = cambiar ? columns.filter((c) => c.header && c.sortable !== false) : [];
  if (rows.length === 0 && !onMore) return empty ?? <EmptyState title={t('vacio')} />;
  const mas = async () => {
    setTrayendo(true);
    try {
      await onMore?.();
    } finally {
      setTrayendo(false);
    }
  };
  return (
    <div className="k-table">
      {ordenables.length > 0 && (
        <div className="k-sort-phone">
          <Corta
            label={t('ordenar')} value={orden ? `${orden.key}|${orden.dir}` : ''} placeholder={onSort && orden ? undefined : t('sinOrden')}
            options={ordenables.flatMap((c) => [{ value: `${c.key}|asc`, label: `${c.header} ↑` }, { value: `${c.key}|desc`, label: `${c.header} ↓` }])}
            onChange={(v) => {
              const corte = v.lastIndexOf('|');
              if (corte < 0) setPropio(undefined);
              else cambiar?.({ key: v.slice(0, corte), dir: v.endsWith('desc') ? 'desc' : 'asc' });
            }}
          />
        </div>
      )}
      <div className="m-table-wrap">
        {/* Los `role` van escritos: al volverse lista en el celular, el navegador deja de anunciarla como tabla. */}
        <table className="m-table" role="table">
          <caption className="m-table-caption">{caption}</caption>
          <thead role="rowgroup">
            <tr role="row">
              {columns.map((c) => (
                <th key={c.key} role="columnheader" scope="col" className={`m-table-th m-table-align-${c.align ?? 'left'}`} aria-sort={orden?.key === c.key ? (orden.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {ordenables.includes(c) ? <button type="button" className="k-sort" onClick={() => cambiar?.({ key: c.key, dir: orden?.key === c.key && orden.dir === 'asc' ? 'desc' : 'asc' })}>{c.header}</button> : c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {filas.map((/** @type {any} */ f, i) => (
              <tr key={getRowKey ? getRowKey(f) : (f.id ?? i)} role="row">
                {columns.map((c) => <td key={c.key} role="cell" data-label={c.header || undefined} className={`m-table-td m-table-align-${c.align ?? 'left'}`}>{c.render ? c.render(f) : pintable(valorDe(c, f))}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {onMore && <p className="k-actions"><Button variant="secondary" busy={trayendo} onClick={mas}>{t('mas')}</Button></p>}
    </div>
  );
}

/**
 * Lista simple: título, detalle y una acción a la derecha.
 * @template T
 * @param {{ items: T[], title: (item: T) => ReactNode, detail?: (item: T) => ReactNode, action?: (item: T) => ReactNode, getKey?: (item: T) => string | number }} props
 */
export function List({ items, title, detail, action, getKey }) {
  return (
    <ul className="k-list">
      {items.map((/** @type {any} */ x, i) => (
        <li key={getKey ? getKey(x) : (x.id ?? i)}>
          <div className="k-list-main">
            <div className="k-list-title">{title(x)}</div>
            {detail && <div className="k-muted">{detail(x)}</div>}
          </div>
          {action?.(x)}
        </li>
      ))}
    </ul>
  );
}

/* ---------- Calendario ---------- */

/** @typedef {{ id: string | number, start: string, title: string, detail?: ReactNode, tone?: Tone }} CalendarEvent */

const sumar = (/** @type {string} */ dia, /** @type {number} */ n) => {
  const d = enFecha(dia);
  d.setDate(d.getDate() + n);
  return dayOf(d);
};

/**
 * El mes, y lo del día elegido en orden de hora. Las fechas van en la hora del aparato.
 * `onMonth` avisa qué mes se ve, al abrir y al cambiar: `from` incluido, `to` no.
 * @template {CalendarEvent} E
 * @param {{ events: E[], day: string, onDay: (day: string) => void, onMonth?: (range: { from: string, to: string }) => void, action?: (event: E) => ReactNode }} props
 */
export function Calendar({ events, day, onDay, onMonth, action }) {
  const mes = day.slice(0, 7);
  const hoy = dayOf(Date.now());
  const caja = useRef(/** @type {HTMLDivElement | null} */ (null));
  const enfocar = useRef(false);
  const avisar = useRef(onMonth);
  avisar.current = onMonth;
  const porDia = useMemo(() => {
    const m = /** @type {Map<string, E[]>} */ (new Map());
    for (const e of [...events].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))) m.set(dayOf(e.start), [...(m.get(dayOf(e.start)) ?? []), e]);
    return m;
  }, [events]);
  useEffect(() => {
    const primero = enFecha(`${mes}-01`);
    avisar.current?.({ from: primero.toISOString(), to: new Date(primero.getFullYear(), primero.getMonth() + 1, 1).toISOString() });
  }, [mes]);
  useEffect(() => {
    if (enfocar.current) /** @type {HTMLElement | null | undefined} */ (caja.current?.querySelector('[aria-pressed="true"]'))?.focus();
    enfocar.current = false;
  }, [day]);

  const primero = enFecha(`${mes}-01`);
  const lunes = sumar(`${mes}-01`, -((primero.getDay() + 6) % 7));
  const largo = new Date(primero.getFullYear(), primero.getMonth() + 1, 0).getDate();
  const dias = Array.from({ length: Math.ceil((((primero.getDay() + 6) % 7) + largo) / 7) * 7 }, (_, i) => sumar(lunes, i));
  const otroMes = (/** @type {number} */ n) => {
    const d = new Date(primero.getFullYear(), primero.getMonth() + n, 1);
    onDay(dayOf(d) === `${hoy.slice(0, 7)}-01` ? hoy : dayOf(d));
  };
  const tecla = (/** @type {import('react').KeyboardEvent} */ e) => {
    const paso = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!paso) return;
    e.preventDefault();
    enfocar.current = true;
    onDay(sumar(day, paso));
  };
  const delDia = porDia.get(day) ?? [];
  const nombreMes = primero.toLocaleDateString(lang(), { month: 'long', year: 'numeric' });
  return (
    <div className="k-cal">
      <div>
        <div className="k-cal-bar">
          <h2 aria-live="polite">{nombreMes}</h2>
          <Button variant="secondary" size="sm" onClick={() => onDay(hoy)}>{t('hoy')}</Button>
          <Button variant="secondary" size="sm" icon aria-label={t('anterior')} onClick={() => otroMes(-1)}>‹</Button>
          <Button variant="secondary" size="sm" icon aria-label={t('siguiente')} onClick={() => otroMes(1)}>›</Button>
        </div>
        <div className="k-month" role="group" aria-label={nombreMes} ref={caja} onKeyDown={tecla}>
          {dias.slice(0, 7).map((d) => <div key={d} className="k-weekday" aria-hidden="true">{enFecha(d).toLocaleDateString(lang(), { weekday: 'short' })}</div>)}
          {dias.map((d) => {
            const suyos = d.startsWith(mes) ? (porDia.get(d) ?? []) : [];
            return (
              <button
                key={d} type="button" className={cx('k-day', !d.startsWith(mes) && 'is-out')} tabIndex={d === day ? 0 : -1} aria-pressed={d === day} aria-current={d === hoy ? 'date' : undefined}
                aria-label={`${formatDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}${suyos.length > 0 ? `, ${suyos.length} ${t('eventos')}` : ''}`} onClick={() => onDay(d)}
              >
                <span className="k-day-n">{Number(d.slice(8))}</span>
                <span className="k-day-events">
                  {suyos.slice(0, 2).map((e) => <span key={e.id} className={`k-chip k-chip-${e.tone ?? 'neutral'}`}>{e.title}</span>)}
                  {suyos.length > 2 && <span className="k-more">+{suyos.length - 2}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <section className="k-agenda" aria-live="polite">
        <h3>{formatDate(day, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
        {delDia.length === 0 ? <p className="k-muted">{t('nadaEseDia')}</p> : (
          <List items={delDia} title={(e) => e.title} detail={(e) => <>{!SOLO_DIA.test(e.start) && formatTime(e.start)}{!SOLO_DIA.test(e.start) && e.detail && ' · '}{e.detail}</>} action={action} />
        )}
      </section>
    </div>
  );
}

/* ---------- Puntos ---------- */

const ALTO_PUNTOS = 160;
const DE_A = 20;

/**
 * Cada caso es un punto, repartidos por un número (minutos de espera, valor, días). Se toca una columna y salen cuáles son.
 * `steps` son los cortes, de menor a mayor: con [5, 15] hay tres columnas, menos de 5, de 5 a 15, y 15 o más.
 * @template T
 * @param {{ label: string, items: T[], value: (item: T) => number | null | undefined, steps: number[], format?: (n: number) => string, title: (item: T) => ReactNode, detail?: (item: T) => ReactNode, action?: (item: T) => ReactNode }} props
 */
export function Dots({ label, items, value, steps, format = (n) => n.toLocaleString(lang()), title, detail, action }) {
  const [tocada, setTocada] = useState(/** @type {number | null} */ (null));
  const [hasta, setHasta] = useState(DE_A);
  const caja = useRef(/** @type {HTMLDivElement | null} */ (null));
  const cortes = [...new Set(steps)].sort((a, b) => a - b);
  const columnas = Array.from({ length: cortes.length + 1 }, () => /** @type {T[]} */ ([]));
  // Si la app cambia los cortes, la columna tocada puede dejar de existir.
  const elegida = tocada !== null && tocada < columnas.length ? tocada : null;
  let sinDato = 0;
  for (const x of items) {
    const n = value(x);
    if (typeof n !== 'number' || !Number.isFinite(n)) sinDato += 1;
    else columnas[cortes.filter((s) => n >= s).length].push(x);
  }
  const mayor = Math.max(1, ...columnas.map((c) => c.length));
  // Con miles, un punto vale por varios: se sigue leyendo y no traba el celular.
  const porPunto = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((k) => mayor / k <= 150) ?? Math.ceil(mayor / 150);
  const alto = Math.ceil(mayor / porPunto);
  const porFila = Math.max(3, Math.ceil(Math.sqrt(alto * 0.45)));
  const ancho = Math.min(porFila * 14, (ALTO_PUNTOS * porFila) / Math.ceil(alto / porFila));
  const nombre = (/** @type {number} */ i) => (cortes.length === 0 ? label : i === 0 ? `${t('menosDe')} ${format(cortes[0])}` : i === cortes.length ? `${format(cortes[i - 1])} ${t('oMas')}` : `${format(cortes[i - 1])} ${t('a')} ${format(cortes[i])}`);
  const elegir = (/** @type {number} */ i) => {
    setTocada(i === elegida ? null : i);
    setHasta(DE_A);
  };
  const tecla = (/** @type {import('react').KeyboardEvent} */ e) => {
    const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!paso) return;
    e.preventDefault();
    const todas = [.../** @type {HTMLDivElement} */ (caja.current).querySelectorAll('button')];
    todas[Math.max(0, Math.min(todas.length - 1, todas.indexOf(/** @type {HTMLButtonElement} */ (document.activeElement)) + paso))]?.focus();
  };
  const suyos = elegida === null ? [] : columnas[elegida];
  const notas = [porPunto > 1 && `${t('cadaPunto')} ${porPunto}.`, sinDato > 0 && `${sinDato} ${t('sinDato')}.`].filter(Boolean).join(' ');
  return (
    <div className="k-dots">
      <div className="k-dots-cols" role="group" aria-label={label} ref={caja} onKeyDown={tecla}>
        {columnas.map((c, i) => (
          <button key={cortes[i] ?? 'mas'} type="button" className="k-dots-col" aria-pressed={i === elegida} aria-label={`${nombre(i)}: ${c.length}`} onClick={() => elegir(i)}>
            <span className="k-dots-n">{c.length}</span>
            <span className="k-dots-pila" style={{ gridTemplateColumns: `repeat(${porFila}, 1fr)`, width: ancho }}>
              {Array.from({ length: Math.ceil(c.length / porPunto) }, (_, n) => <i key={n} />)}
            </span>
            <span className="k-dots-eje">{nombre(i)}</span>
          </button>
        ))}
      </div>
      <p className="k-muted" aria-live="polite">{elegida === null ? t('tocaTramo') : `${suyos.length} ${t('de')} ${items.length}: ${nombre(elegida)}.`}{notas && ` ${notas}`}</p>
      {suyos.length > 0 && <List items={suyos.slice(0, hasta)} title={title} detail={detail} action={action} />}
      {suyos.length > hasta && <div className="k-actions"><Button variant="secondary" size="sm" onClick={() => setHasta(hasta + DE_A)}>{t('mas')}</Button></div>}
    </div>
  );
}

/* ---------- Avisos ---------- */

/** Un aviso que se queda en la página. @param {{ tone?: 'info' | 'success' | 'danger' | 'neutral', title?: string, action?: ReactNode, children?: ReactNode }} props */
export function Banner({ tone = 'info', title, action, children }) {
  return (
    <div className={`m-banner m-banner-${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      <div className="m-banner-body">
        {title && <div className="m-banner-title">{title}</div>}
        {children && <div className="m-banner-desc">{children}</div>}
      </div>
      {action && <div className="m-banner-action">{action}</div>}
    </div>
  );
}

/** Con una ventana abierta, lo de afuera no se ve ni se toca: el aviso va adentro de ella, y al cerrarse vuelve a la página. @param {{ children: ReactNode }} props */
function Encima({ children }) {
  const [ventana, setVentana] = useState(/** @type {Element | null} */ (null));
  useLayoutEffect(() => {
    const mirar = () => setVentana([...document.querySelectorAll('dialog[open]')].pop() ?? null);
    mirar();
    document.addEventListener('close', mirar, true);
    return () => document.removeEventListener('close', mirar, true);
  }, []);
  return ventana ? createPortal(<div role="status">{children}</div>, ventana) : children;
}

/**
 * Cómo salió una acción. `run` la corre y dice el resultado: el texto que devuelve, `{ done, undo }` si se puede deshacer,
 * `{ problem }` si no se pudo, o el error. `undo` también puede devolver `{ problem }`.
 * Pon `toast` una vez, al final de la página.
 */
export function useAction() {
  const [aviso, setAviso] = useState(/** @type {{ texto: string, mal?: boolean, deshacer?: () => Promise<unknown> } | null} */ (null));
  const [busy, setBusy] = useState(false);
  // Lo que salió bien se va solo; con «Deshacer», da más tiempo. Un problema se queda hasta que lo cierren.
  useEffect(() => {
    if (!aviso || aviso.mal) return undefined;
    const id = window.setTimeout(() => setAviso(null), aviso.deshacer ? 9000 : 5000);
    return () => window.clearTimeout(id);
  }, [aviso]);
  const corriendo = useRef(false);
  const run = useCallback(async (/** @type {() => Promise<string | { problem?: string, done?: string, undo?: () => Promise<unknown> } | void>} */ accion) => {
    if (corriendo.current) return false; // un doble toque no la corre dos veces
    corriendo.current = true;
    setBusy(true);
    setAviso(null);
    try {
      const r = await accion();
      const problema = typeof r === 'object' ? r?.problem : undefined;
      if (problema) setAviso({ texto: problema, mal: true });
      else if (typeof r === 'string' && r) setAviso({ texto: r });
      else if (typeof r === 'object' && r?.done) setAviso({ texto: r.done, deshacer: r.undo });
      return !problema;
    } catch (/** @type {any} */ e) {
      setAviso({ texto: e?.code === 'network_error' ? t('guardarSinRed') : errorText(e), mal: true });
      return false;
    } finally {
      corriendo.current = false;
      setBusy(false);
    }
  }, []);
  const toast = (
    <div role="status" aria-live="polite">
      {aviso && (
        <Encima>
          <div className={cx('m-toast', aviso.mal && 'is-error')}>
            <span className="m-toast-text">{aviso.texto}</span>
            {aviso.deshacer && <button type="button" className="m-toast-undo" onClick={() => run(async () => { const r = /** @type {any} */ (await aviso.deshacer?.()); return r?.problem ? { problem: r.problem } : undefined; })}>{t('deshacer')}</button>}
            <button type="button" className="m-toast-close" aria-label={t('cerrar')} onClick={() => setAviso(null)}>×</button>
          </div>
        </Encima>
      )}
    </div>
  );
  return { run, busy, toast };
}

/** Pide confirmar antes de algo que no tiene vuelta. @param {{ open: boolean, title: string, message?: ReactNode, confirmLabel?: string, tone?: 'default' | 'danger', busy?: boolean, onConfirm: () => void, onCancel: () => void }} props */
export function ConfirmDialog({ open, title, message, confirmLabel, tone = 'default', busy, onConfirm, onCancel }) {
  const ref = useRef(/** @type {HTMLDialogElement | null} */ (null));
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d || !open) return undefined;
    d.showModal();
    return () => d.close();
  }, [open]);
  // La ventana cerrada se queda en la página: así, al cerrarse, el navegador devuelve el foco a quien la abrió.
  return (
    <dialog
      ref={ref} className="k-dialog" aria-labelledby={id} aria-describedby={message ? `${id}-detalle` : undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      onClose={() => {
        // El navegador cierra al segundo Escape aunque se le pida que no: la ventana y `open` quedan iguales.
        if (!open || ref.current?.open) return;
        if (busy) ref.current?.showModal();
        else onCancel();
      }}
    >
      {open && (
        <>
          <h2 id={id}>{title}</h2>
          {message && <p id={`${id}-detalle`}>{message}</p>}
          <div className="k-actions">
            <Button variant="secondary" disabled={busy} onClick={onCancel}>{t('cancelar')}</Button>
            <Button variant={tone === 'danger' ? 'danger' : 'primary'} busy={busy} onClick={onConfirm}>{confirmLabel ?? t('confirmar')}</Button>
          </div>
        </>
      )}
    </dialog>
  );
}
