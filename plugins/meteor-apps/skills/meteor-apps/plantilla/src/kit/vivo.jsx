/**
 * Lo que hace que una pantalla se sienta viva: personas, iconos, movimiento, hoja del celular y búsqueda.
 * Lo usan los cuatro sistemas de diseño. Cómo se usa: GUIA.md. No lo cambies: lo tuyo va aparte.
 * @import { ReactNode, CSSProperties } from 'react'
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';

const ingles = () => document.documentElement.lang === 'en';
const di = (/** @type {string} */ es, /** @type {string} */ en) => (ingles() ? en : es);
export const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
/** Variables de CSS en `style`, sin pelear con los tipos. @param {Record<string, string | number | undefined>} v */
export const vars = (v) => /** @type {CSSProperties} */ (v);

/* ---------- Iconos ---------- */

const ICONOS = {
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  right: <path d="m9 5 7 7-7 7" />,
  left: <path d="m15 5-7 7 7 7" />,
  down: <path d="m5 9 7 7 7-7" />,
  up: <path d="m5 15 7-7 7 7" />,
  day: <path d="M4 7h7M4 12h13M9 17h11" />,
  people: <><circle cx="9" cy="8.5" r="3.5" /><path d="M3 19.5c.6-3.4 3-5 6-5s5.4 1.6 6 5M15.5 5.3a3.5 3.5 0 0 1 0 6.4M17.5 14.9c1.9.7 3.1 2.2 3.5 4.6" /></>,
  chat: <path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 19.5l1.4-4.7A7.5 7.5 0 1 1 20 11.5Z" />,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></>,
  home: <path d="m4 11 8-7 8 7v8.5h-5.5V14h-5v5.5H4Z" />,
  note: <><path d="M9 18V5.5l10-2V16" /><ellipse cx="6.5" cy="18" rx="2.5" ry="2" /><ellipse cx="16.5" cy="16" rx="2.5" ry="2" /></>,
  truck: <path d="M3 6h11v10H3zM14 10h4l3 3v3h-7zM7 18.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4ZM17 18.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4Z" />,
  box: <path d="m12 3 8 4.3v9.4L12 21l-8-4.3V7.3ZM4 7.3l8 4.4 8-4.4M12 11.7V21" />,
  undo: <path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3" />,
  play: <path d="M8 5.5v13l10.5-6.5Z" />,
  pause: <path d="M8.5 5.5v13M15.5 5.5v13" />,
  ruler: <path d="M4 15.5 15.5 4 20 8.5 8.5 20ZM8 11.5l2 2M11 8.5l2 2M14 5.5l2 2" />,
  filter: <path d="M4 7h16M7 12h10M10 17h4" />,
  weights: <path d="M3 12h18M6.5 7v10M17.5 7v10M4 9.5v5M20 9.5v5" />,
  calendar: <path d="M5 6h14v14H5zM5 10.5h14M9 3.5V7M15 3.5V7" />,
  minus: <path d="M5 12h14" />,
  bars: <path d="M5 19v-5M12 19V10M19 19V5" />,
  bookmark: <path d="M7 4.5h10v15l-5-3.8-5 3.8Z" />,
  enter: <path d="M19 6v5a3 3 0 0 1-3 3H5M9 10l-4 4 4 4" />,
  file: <path d="M7 3.5h7l4 4V20.5H7ZM14 3.5V8h4M10 12.5h5M10 16h5" />,
  trash: <path d="M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7M10.500 10.500v5.500M13.500 10.500v5.500" />,
};
/** @typedef {keyof typeof ICONOS} IconName */
/** Un icono de línea. Es adorno: el nombre lo pone el botón. @param {{ name: IconName, size?: number }} props */
export function Icon({ name, size = 18 }) {
  return (
    <span className="k-ic" aria-hidden="true">
      <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{ICONOS[name]}</svg>
    </span>
  );
}

/* ---------- Personas ---------- */

const PIEL = ['#f2cdb4', '#e2b08c', '#c98d66', '#9a6545', '#6f4730'];
const PELO = ['#1d1a1c', '#33231d', '#5a3825', '#8a5a34', '#b9b4b2'];
const ROPA = ['#f6f3ee', '#2f3a56', '#d9546f', '#3f7f74', '#e7c64f', '#6d5bb0', '#20242b', '#a9c4e6'];
const ATRAS = {
  1: () => <path d="M17 28q0-17 15-17t15 17v22H17Z" />,
  2: () => <><circle cx="20" cy="21" r="8" /><circle cx="44" cy="21" r="8" /><circle cx="32" cy="14" r="9" /><circle cx="24" cy="15" r="7.5" /><circle cx="40" cy="15" r="7.5" /><circle cx="18" cy="29" r="6" /><circle cx="46" cy="29" r="6" /></>,
  3: () => <circle cx="32" cy="8.5" r="6" />,
  5: () => <path d="M17.5 26q0-15.5 14.5-15.5T46.500 26v11.5q0 3-3 3h-23q-3 0-3-3Z" />,
  6: () => <path d="M42 14q11 3 9 17-1 9 2 14-9-2-10-13Z" />,
};
const FRENTE = [
  'M20 26q-2-14 12-14t12 14q-1-6-4-7-8 1.5-16 0-3 1-4 7Z', 'M20 28q-1-15 12-15t12 15q-2-8-11-11-3 7-13 11Z', 'M21 23q3-7 11-7t11 7q-3-3-5-3-6 1.5-12 0-2 0-5 3Z', 'M20 27q-1-14 12-14t12 14q-3-7-12-8-9 1-12 8Z',
  'M20 27q-3-13 8-15 3-2.5 9 0 9 2 7 15-2-5-4-7-9 1-15-3-3 4-5 10Z', 'M20 27q-1-14 12-14t12 14l-1-5.5H21Z', 'M20 26q0-13 12-13t12 13q-5-3-8-9-6 7-16 9Z',
  'M21 31q0 12 11 12t11-12q-2 4-6 4-5-1.5-10 0-4 0-6-4ZM20.500 24q0-11 11.5-11t11.5 11q-2-6-4-6.500-7.500 1-15 0-2 .5-4 6.5Z',
];
/** Cuántos retratos distintos hay: `look` va de 0 a LOOKS - 1. */
export const LOOKS = 8 * 5 * 5 * 8 * 2;

/** Un retrato dibujado. `look` lo escoge una persona: nunca lo saques del nombre, porque supondrías cómo es alguien. */
function Retrato({ look }) {
  const n = Math.abs(Math.trunc(look)) % LOOKS;
  const peinado = n % 8;
  const pelo = PELO[Math.trunc(n / 8) % 5];
  const piel = PIEL[Math.trunc(n / 40) % 5];
  const ropa = ROPA[Math.trunc(n / 200) % 8];
  const gafas = n >= 1600;
  return (
    <svg viewBox="6 2 52 52">
      <g fill={pelo}>{ATRAS[peinado]?.()}</g>
      <path d="M12 64q0-19 20-19t20 19Z" fill={ropa} />
      <path d="M26.5 34h11v11.5q-5.500 5-11 0Z" fill={piel} />
      <path d="M26 38h12v7q-6 5-12 0Z" opacity=".12" />
      <g fill={piel}><ellipse cx="20" cy="28.5" rx="2.2" ry="3" /><ellipse cx="44" cy="28.5" rx="2.2" ry="3" /><path d="M20.5 24q0-10 11.5-10t11.5 10v5q0 12-11.5 12T20.500 29Z" /></g>
      <path d={FRENTE[peinado]} fill={pelo} />
      <g fill="#1b1517"><ellipse cx="27.3" cy="28" rx="1.35" ry="1.7" /><ellipse cx="36.7" cy="28" rx="1.35" ry="1.7" /></g>
      <g fill="none" stroke="#1b1517" strokeLinecap="round">
        <path d="M28.5 34.8q3.500 2.800 7 0" strokeWidth="1.3" />
        <path d="M25.2 24.6q2-1 4 0M34.800 24.600q2-1 4 0" strokeWidth="1.1" opacity=".6" />
        {gafas && <g strokeWidth="1.1"><circle cx="27.3" cy="28.2" r="4" /><circle cx="36.7" cy="28.2" r="4" /><path d="M31.3 28h1.4" /></g>}
      </g>
    </svg>
  );
}

const iniciales = (/** @type {string} */ n) => n.trim().split(/\s+/).filter((p) => /^\p{L}/u.test(p)).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '·';

/** @typedef {{ name: string, look?: number | null, photo?: string | null }} Someone */
/**
 * Una persona: su foto, el retrato dibujado que alguien le escogió, o sus iniciales.
 * @param {{ who: Someone, size?: number | null, className?: string }} props `size` en `null` lo decide tu CSS
 */
export function Avatar({ who, size = 40, className = '' }) {
  return (
    <span className={`k-cara ${className}`} aria-hidden="true" style={size == null ? undefined : { width: size, height: size }}>
      {who.photo ? <img src={who.photo} alt="" /> : who.look != null ? <Retrato look={who.look} /> : <b>{iniciales(who.name)}</b>}
    </span>
  );
}

/** Varias personas, una sobre otra. @param {{ people: Someone[], size?: number, max?: number }} props */
export function AvatarStack({ people, size = 30, max = 5 }) {
  return <span className="k-pila" aria-hidden="true">{people.slice(0, max).map((p, i) => <Avatar key={i} who={p} size={size} />)}</span>;
}

/** Escoger un retrato dibujado, en una hilera. @param {{ value: number | null, onChange: (look: number) => void, label?: string }} props */
export function LookPicker({ value, onChange, label = di('Retrato', 'Portrait') }) {
  const [desde, setDesde] = useState(0);
  // Saltos que cambian peinado, pelo, piel y ropa a la vez: así cada hilera es variada.
  const opciones = Array.from({ length: 6 }, (_, i) => ((desde + i) * 397 + 11) % LOOKS);
  return (
    <div className="k-actions" role="group" aria-label={label}>
      {opciones.map((n, i) => (
        <button key={n} type="button" className="m-btn m-btn-ghost m-btn-icon" aria-label={`${label} ${desde + i + 1}`} aria-pressed={n === value} onClick={() => onChange(n)} style={{ outline: n === value ? '2.5px solid var(--marca-texto)' : undefined }}>
          <Avatar who={{ name: '', look: n }} size={36} />
        </button>
      ))}
      <button type="button" className="m-btn m-btn-secondary m-btn-sm" onClick={() => setDesde((d) => d + 6)}>{di('Otros', 'More')}</button>
    </div>
  );
}

/* ---------- Pantalla y movimiento ---------- */

/** `true` si la pantalla cumple, y se entera cuando cambia: `useMedia('(min-width: 820px)')`. @param {string} query */
export function useMedia(query) {
  const [si, setSi] = useState(() => window.matchMedia?.(query).matches ?? true);
  useEffect(() => {
    const m = window.matchMedia?.(query);
    if (!m) return undefined;
    const cambio = () => setSi(m.matches);
    cambio();
    m.addEventListener('change', cambio);
    return () => m.removeEventListener('change', cambio);
  }, [query]);
  return si;
}

/** La hora, cada minuto. Con la pestaña escondida no hace nada. Solo mira el reloj del aparato: no consulta datos. */
export function useNow() {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    let id = 0;
    // Una vez, al cambiar el minuto; escondida no corre, y al volver se pone al día.
    const vuelve = () => {
      window.clearTimeout(id);
      if (document.hidden) return;
      setAhora(new Date());
      id = window.setTimeout(vuelve, 60e3 - (Date.now() % 60e3));
    };
    vuelve();
    document.addEventListener('visibilitychange', vuelve);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener('visibilitychange', vuelve);
    };
  }, []);
  return ahora;
}

/**
 * Un resorte: el movimiento se puede interrumpir a mitad de camino y sigue desde donde iba.
 * @param {number} inicio @param {(v: number) => void} pinta @param {{ k?: number, c?: number }} [o]
 */
export function spring(inicio, pinta, { k = 170, c = 26 } = {}) {
  let v = inicio;
  let vel = 0;
  let meta = inicio;
  let id = 0;
  let antes = 0;
  const paso = (/** @type {number} */ t) => {
    const dt = Math.min(0.032, (t - antes) / 1000 || 0.016);
    antes = t;
    for (let i = 0; i < 2; i += 1) {
      vel += ((-k * (v - meta) - c * vel) * dt) / 2;
      v += (vel * dt) / 2;
    }
    if (Math.abs(v - meta) < 0.001 * (Math.abs(meta) || 1) && Math.abs(vel) < 0.01) {
      v = meta;
      vel = 0;
      id = 0;
      pinta(v);
      return;
    }
    pinta(v);
    id = requestAnimationFrame(paso);
  };
  return {
    /** Va hacia `m`. Con `ya`, salta. */
    to(/** @type {number} */ m, ya = false) {
      meta = m;
      if (ya || reducedMotion()) {
        cancelAnimationFrame(id);
        id = 0;
        v = m;
        vel = 0;
        pinta(v);
      } else if (!id) {
        antes = performance.now();
        id = requestAnimationFrame(paso);
      }
    },
    stop() { cancelAnimationFrame(id); id = 0; },
    get value() { return v; },
    get target() { return meta; },
  };
}

/** Un número que llega a su valor con un resorte. @param {{ value: number, format?: (n: number) => string }} props */
export function Rolling({ value, format = (n) => Math.round(n).toLocaleString('es-CO') }) {
  const ref = useRef(/** @type {HTMLSpanElement | null} */ (null));
  const escribir = useRef(format);
  escribir.current = format;
  const r = useMemo(() => spring(value, (v) => { if (ref.current) ref.current.textContent = escribir.current(v); }, { k: 220, c: 30 }), []);
  useEffect(() => { r.to(value); return () => r.stop(); }, [r, value]);
  return <span ref={ref} style={{ fontVariantNumeric: 'tabular-nums' }}>{format(r.value)}</span>;
}

/* ---------- Hoja y búsqueda ---------- */

/**
 * Una hoja: en el celular sube desde abajo y se arrastra para cerrarla; en el computador es una ventana.
 * @param {{ open: boolean, onClose: () => void, label: string, children?: ReactNode }} props
 */
export function Sheet({ open, onClose, label, children }) {
  const ref = useRef(/** @type {HTMLDialogElement | null} */ (null));
  const papel = useRef(/** @type {HTMLDivElement | null} */ (null));
  const desde = useRef(/** @type {number | null} */ (null));
  const baja = useRef(0);
  const conMenu = useRef(false); // con un menú abierto adentro, tocar el fondo cierra solo el menú
  useEffect(() => {
    const d = ref.current;
    if (!d || !open) return undefined;
    d.showModal();
    papel.current?.focus(); // y no el botón de cerrar, que es el primero
    return () => d.close();
  }, [open]);
  const mover = (/** @type {number} */ y) => {
    baja.current = Math.max(0, y);
    if (papel.current) papel.current.style.transform = baja.current ? `translateY(${baja.current}px)` : '';
  };
  const soltar = () => {
    if (desde.current === null) return;
    desde.current = null;
    if (baja.current > 90) onClose();
    mover(0);
  };
  return (
    <dialog
      ref={ref} className="k-hoja" aria-label={label}
      onPointerDown={() => { conMenu.current = Boolean(ref.current?.querySelector('.k-mas-t')); }}
      onClick={(e) => e.target === ref.current && !conMenu.current && onClose()}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
    >
      {open && (
        <div className="k-hoja-p" ref={papel} tabIndex={-1}>
          <button
            type="button" className="k-hoja-a" aria-label={di('Cerrar', 'Close')} onClick={onClose}
            onPointerDown={(e) => { desde.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => { if (desde.current !== null) mover(e.clientY - desde.current); }}
            onPointerUp={soltar} onPointerCancel={soltar}
          />
          {children}
        </div>
      )}
    </dialog>
  );
}

/** @typedef {{ id: string | number, label: string, detail?: string, icon?: IconName, run: () => void }} CreateOption */
/**
 * Un solo «+» para lo que se crea en una pantalla: el botón se abre en una tarjeta con las opciones. Entre dos y ocho.
 * @param {{ label: string, options: CreateOption[] }} props
 */
export function CreateMenu({ label, options }) {
  const [abierta, setAbierta] = useState(false);
  const raiz = useRef(/** @type {HTMLSpanElement | null} */ (null));
  const caja = useRef(/** @type {HTMLDivElement | null} */ (null));
  const conTeclado = useRef(false);
  const id = useId();
  // Va en la capa de arriba (`popover`): una hoja o una tabla con desplazamiento la cortaban. Alineada a la derecha del
  // botón, corrida lo que haga falta para que quepa, y hacia arriba si abajo no hay lugar.
  useLayoutEffect(() => {
    const el = caja.current;
    if (!abierta || !el || !raiz.current) return;
    el.showPopover?.();
    const b = raiz.current.getBoundingClientRect();
    const { clientWidth: ancho, clientHeight: alto } = document.documentElement;
    const abajo = b.bottom + 8 + el.offsetHeight <= alto - 14;
    el.style.left = `${Math.max(14, Math.min(b.right - el.offsetWidth, ancho - 14 - el.offsetWidth))}px`;
    el.style.top = `${abajo ? b.bottom + 8 : Math.max(14, b.top - 8 - el.offsetHeight)}px`;
  }, [abierta]);
  useEffect(() => {
    if (!abierta) return undefined;
    if (conTeclado.current) caja.current?.querySelector('button')?.focus();
    const afuera = (/** @type {PointerEvent} */ e) => { if (!raiz.current?.contains(/** @type {Node} */ (e.target))) setAbierta(false); };
    const seCorrio = (/** @type {Event} */ e) => { if (!caja.current?.contains(/** @type {Node} */ (e.target))) setAbierta(false); };
    document.addEventListener('pointerdown', afuera);
    window.addEventListener('scroll', seCorrio, true);
    window.addEventListener('resize', seCorrio);
    return () => {
      document.removeEventListener('pointerdown', afuera);
      window.removeEventListener('scroll', seCorrio, true);
      window.removeEventListener('resize', seCorrio);
    };
  }, [abierta]);
  const cerrar = () => {
    setAbierta(false);
    raiz.current?.querySelector('button')?.focus({ preventScroll: true });
  };
  const tecla = (/** @type {import('react').KeyboardEvent} */ e) => {
    if (!abierta) return;
    if (e.repeat && e.key === 'Enter') { e.preventDefault(); return; } // sostenido, abría y elegía la primera
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); return; }
    if (e.key === 'Tab') { setAbierta(false); return; }
    const todas = [...(caja.current?.querySelectorAll('button') ?? [])];
    const i = todas.indexOf(/** @type {HTMLButtonElement} */ (document.activeElement));
    const a = { ArrowDown: i + 1, ArrowUp: i < 0 ? todas.length - 1 : i - 1, Home: 0, End: todas.length - 1 }[e.key];
    if (a === undefined) return;
    e.preventDefault();
    todas[(a + todas.length) % todas.length]?.focus();
  };
  return (
    <span className="k-mas" ref={raiz} onKeyDown={tecla}>
      <button
        type="button" className="m-btn m-btn-primary" aria-haspopup="menu" aria-expanded={abierta} aria-controls={abierta ? id : undefined}
        onClick={(e) => {
          conTeclado.current = e.detail === 0;
          e.currentTarget.focus({ preventScroll: true }); // Safari no enfoca al hacer clic, y sin foco Escape cerraba la hoja y no el menú
          setAbierta(!abierta);
        }}
      >
        <Icon name="plus" /> {label}
      </button>
      {abierta && (
        // Sin el `preventDefault`, un clic en el borde de la tarjeta le quitaba el foco al menú y Escape cerraba la hoja.
        <div className="k-mas-t" id={id} popover="manual" role="menu" aria-label={label} ref={caja} onMouseDown={(e) => e.preventDefault()}>
          {options.map((o) => (
            <button key={o.id} type="button" role="menuitem" tabIndex={-1} onClick={() => { cerrar(); o.run(); }}>
              <span className="k-mas-i"><Icon name={o.icon ?? 'plus'} size={20} /></span>
              <span className="k-mas-x"><b>{o.label}</b>{o.detail && <small>{o.detail}</small>}</span>
            </button>
          ))}
        </div>
      )}
    </span>
  );
}

const plano = (/** @type {string} */ s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** @typedef {{ id: string | number, label: string, detail?: string, icon?: IconName, who?: Someone, run: () => void }} Command */
/**
 * Buscar o hacer, con ⌘K o Ctrl+K desde cualquier parte. Las cosas ya están en pantalla: no consulta nada.
 * @param {{ open: boolean, onOpen: (open: boolean) => void, commands: Command[], placeholder: string }} props
 */
export function CommandPalette({ open, onOpen, commands, placeholder }) {
  const ref = useRef(/** @type {HTMLDialogElement | null} */ (null));
  const [texto, setTexto] = useState('');
  const [activa, setActiva] = useState(0);
  const id = useId();
  const visibles = useMemo(() => {
    const q = plano(texto).split(/\s+/).filter(Boolean);
    return commands.filter((c) => q.every((w) => plano(`${c.label} ${c.detail ?? ''}`).includes(w))).slice(0, 8);
  }, [commands, texto]);
  const alternar = useRef(() => {});
  alternar.current = () => onOpen(!open);
  useEffect(() => {
    const tecla = (/** @type {KeyboardEvent} */ e) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      alternar.current();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);
  useEffect(() => {
    const d = ref.current;
    if (!d || !open) return undefined;
    setTexto('');
    setActiva(0);
    d.showModal();
    return () => d.close();
  }, [open]);
  const ir = useCallback((/** @type {Command | undefined} */ c) => {
    if (!c) return;
    onOpen(false);
    c.run();
  }, [onOpen]);
  return (
    <dialog ref={ref} className="k-pal" aria-label={placeholder} onClick={(e) => e.target === ref.current && onOpen(false)} onCancel={(e) => { e.preventDefault(); onOpen(false); }}>
      {open && (
        <>
          <label className="k-pal-b">
            <Icon name="search" size={20} />
            <input
              autoFocus type="text" role="combobox" autoComplete="off" placeholder={placeholder} aria-label={placeholder} aria-expanded="true" aria-controls={id} aria-activedescendant={visibles[activa] ? `${id}-${activa}` : undefined} value={texto}
              onChange={(e) => { setTexto(e.target.value); setActiva(0); }}
              onKeyDown={(e) => {
                const paso = { ArrowDown: 1, ArrowUp: -1 }[e.key];
                if (paso && visibles.length) { e.preventDefault(); setActiva((activa + paso + visibles.length) % visibles.length); }
                if (e.key === 'Enter') { e.preventDefault(); ir(visibles[activa]); }
              }}
            />
            <kbd className="k-tecla">esc</kbd>
          </label>
          <ul className="k-pal-l" role="listbox" id={id} aria-label={placeholder}>
            {visibles.map((c, i) => (
              <li key={c.id} id={`${id}-${i}`} role="option" aria-selected={i === activa} onPointerMove={() => setActiva(i)} onClick={() => ir(c)}>
                {c.who ? <Avatar who={c.who} size={28} /> : <Icon name={c.icon ?? 'right'} size={17} />}
                <span>{c.label}</span>
                {c.detail && <small>{c.detail}</small>}
              </li>
            ))}
            {visibles.length === 0 && <li className="k-pal-v" role="presentation">{di('Nada con ese nombre. Prueba con menos letras.', 'Nothing with that name. Try fewer letters.')}</li>}
          </ul>
        </>
      )}
    </dialog>
  );
}
