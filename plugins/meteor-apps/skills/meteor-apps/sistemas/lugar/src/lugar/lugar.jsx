/**
 * Lugar: el espacio es la interfaz. Se escoge sobre la imagen misma, y el filtro es una frase que se toca.
 * Sirve para un edificio, un plano, un salón o un mapa de puestos: pones la imagen y el contorno de cada cosa.
 * Son piezas: reciben tus datos y avisan lo que la persona tocó. No guardan nada ni consultan. Cómo se arma: ../App.jsx.
 * @import { ReactNode } from 'react'
 * @import { Someone } from '../kit/vivo.jsx'
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Avatar, Icon, spring, useMedia, vars } from '../kit/vivo.jsx';
import './lugar.css';

/** «10:00 a. m.» de 10; «5:30 p. m.» de 17.5. @param {number} h */
export function hourText(h) {
  const m = Math.round((h * 60) / 5) * 5;
  const H = Math.floor(m / 60);
  return `${((H + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'a. m.' : 'p. m.'}`;
}

/** @param {{ brand: { nombre: string, logo: string | null }, sections: { id: string, label: string }[], section: string, onSection: (id: string) => void, night?: boolean, children?: ReactNode }} props `night`: la imagen que se ve es de noche */
export function PlaceFrame({ brand, sections, section, onSection, night, children }) {
  return (
    <div className="s-lugar" data-luz={night ? 'noche' : 'dia'}>
      <header className="top"><span className="marca">{brand.logo ? <img src={brand.logo} alt={brand.nombre} /> : brand.nombre}</span><span className="crece" />{sections.map((s) => <button key={s.id} type="button" className="nv" aria-current={s.id === section ? 'page' : undefined} onClick={() => onSection(s.id)}>{s.label}</button>)}</header>
      {children}
    </div>
  );
}

/** Una imagen del lugar a una hora. Con una sola también sirve. @typedef {{ hour: number, src: string }} Light */
/** @typedef {{ size: [number, number], lights: Light[], anchor?: number }} Shot */
/**
 * Algo del lugar que se puede tocar. `wide` y `tall`: sus contornos en porcentaje de cada imagen.
 * @typedef {{ id: string, wide: number[][][], tall: number[][][], label: string, tag: string, who?: Someone, state: 'match' | 'dim' | 'off' | 'free' | 'busy' | 'held' | 'sold' }} Spot
 */
/**
 * El lugar, con lo que se puede tocar encima. La luz se funde entre las imágenes vecinas según `hour`.
 * @param {{ alt: string, wide: Shot, tall: Shot, spots: Spot[], hour: number, active: string | null, onActive: (id: string | null) => void, onPick: (id: string) => void, filtering?: boolean, only?: Spot['state'] | null, panel?: boolean, children?: ReactNode }} props `panel`: hay un panel encima, a la izquierda
 */
export function Place({ alt, wide, tall, spots, hour, active, onActive, onPick, filtering, only, panel, children }) {
  const ancho = useMedia('(min-width: 900px)');
  const toma = ancho ? wide : tall;
  const caja = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [marco, setMarco] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [w, h] = toma.size;
  useLayoutEffect(() => {
    const c = caja.current;
    if (!c) return undefined;
    const encaja = () => {
      const e = Math.max(c.clientWidth / w, c.clientHeight / h);
      // En ancho, lo importante de la imagen (`anchor`) queda a la derecha, libre del texto.
      const x = ancho ? Math.max(c.clientWidth - w * e, Math.min(0, c.clientWidth * (panel ? 0.69 : 0.68) - w * e * (toma.anchor ?? 0.5))) : (c.clientWidth - w * e) / 2;
      setMarco({ x, y: Math.min(0, (c.clientHeight - h * e) * (ancho ? 0.4 : 0)), w: w * e, h: h * e });
    };
    encaja();
    const o = new ResizeObserver(encaja);
    o.observe(c);
    return () => o.disconnect();
  }, [w, h, ancho, panel, toma.anchor]);

  const horas = toma.lights.map((l) => l.hour);
  let a = 0;
  while (a < horas.length - 2 && horas[a + 1] <= hour) a += 1;
  const mezcla = horas.length < 2 ? 0 : Math.max(0, Math.min(1, (hour - horas[a]) / (horas[a + 1] - horas[a])));
  const activo = spots.find((s) => s.id === active);
  const puntos = activo?.[ancho ? 'wide' : 'tall'].flat() ?? [];
  const CLASE = { match: 'si', dim: 'no', off: 'no', free: 'e-libre', busy: 'e-visita', held: 'e-separado', sold: 'e-vendido' };
  return (
    <div className="escena" ref={caja}>
      <div className="mundo" style={{ left: marco.x, top: marco.y, width: marco.w, height: marco.h }}>
        <div className="luces" role="img" aria-label={alt}>{toma.lights.map((l, i) => <img key={l.src} src={l.src} alt="" decoding="async" draggable={false} style={{ opacity: i === a ? 1 : i === a + 1 ? mezcla : 0, zIndex: i === a + 1 ? 1 : 0, visibility: i === a || i === a + 1 ? 'visible' : 'hidden' }} />)}</div>
        <div className={`tapa${filtering ? ' filtra' : ''}`} data-solo={only ? CLASE[only] : undefined} onPointerLeave={() => onActive(null)}>
          <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%">
            {spots.map((s) => (
              <g
                key={s.id} className={`u ${CLASE[s.state]}${s.id === active ? ' on' : ''}${only && s.state === only ? ' sola' : ''}`} role="button" tabIndex={s.state === 'off' || s.state === 'dim' ? -1 : 0} aria-label={`${s.label}, ${s.tag}`}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse') onActive(s.id); }} onFocus={() => onActive(s.id)} onBlur={() => onActive(null)}
                onClick={() => (s.state === 'off' ? onActive(s.id) : onPick(s.id))} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(s.id); } }}
              >
                {s[ancho ? 'wide' : 'tall'].map((p, i) => <polygon key={i} points={p.map(([x, y]) => `${((x / 100) * w).toFixed(1)},${((y / 100) * h).toFixed(1)}`).join(' ')} />)}
              </g>
            ))}
          </svg>
        </div>
      </div>
      {activo && puntos.length > 0 && (
        <div className="eti" aria-hidden="true" style={{ left: marco.x + (puntos.reduce((n, p) => n + p[0], 0) / puntos.length / 100) * marco.w, top: marco.y + (Math.min(...puntos.map((p) => p[1])) / 100) * marco.h }}>
          <b className="num">{activo.id}</b><span className="num">{activo.tag}</span>{activo.who && <Avatar who={activo.who} size={26} />}
        </div>
      )}
      {children}
    </div>
  );
}

/** @typedef {{ id: string, hint: string, value: string | number, options: { value: string | number, label: string }[] }} PhrasePart */
/**
 * El filtro es una frase: cada parte subrayada se toca y pasa a la siguiente opción.
 * @param {{ start: string, parts: PhrasePart[], onChange: (id: string, value: string | number) => void }} props
 */
export function PhraseFilter({ start, parts, onChange }) {
  return (
    <h1>
      {start}{' '}
      {parts.map((p, i) => {
        const cual = Math.max(0, p.options.findIndex((o) => o.value === p.value));
        return <span key={p.id}><span className="jun"><button type="button" className="gira" aria-label={`${p.hint}: ${p.options[cual].label}. Cambiar`} onClick={() => onChange(p.id, p.options[(cual + 1) % p.options.length].value)}><span key={cual} className="gira-t">{p.options[cual].label}</span></button>{i === parts.length - 1 ? '.' : ','}</span>{' '}</span>;
      })}
    </h1>
  );
}

/** La frase y, debajo, lo que cumple. @param {{ phrase: ReactNode, count: ReactNode, items: { id: string, detail: string, price: string }[], active: string | null, onActive: (id: string | null) => void, onPick: (id: string) => void }} props */
export function PhraseResults({ phrase, count, items, active, onActive, onPick }) {
  const ancho = useMedia('(min-width: 900px)');
  const [todos, setTodos] = useState(false);
  const ver = ancho && !todos ? items.slice(0, 5) : items;
  const faltan = items.length - ver.length;
  return (
    <section className="pide">
      {phrase}
      <div className="res">
        <p className="cua" aria-live="polite">{count}</p>
        <div className="pis">
          {ver.map((n) => <button key={n.id} type="button" className={`pi${n.id === active ? ' on' : ''}`} onPointerEnter={(e) => e.pointerType === 'mouse' && onActive(n.id)} onPointerLeave={() => onActive(null)} onFocus={() => onActive(n.id)} onBlur={() => onActive(null)} onClick={() => onPick(n.id)}><b className="num">{n.id}</b><span className="num">{n.detail}</span><span className="num">{n.price}</span></button>)}
          {faltan > 0 && <button type="button" className="mas" onClick={() => setTodos(true)}>{faltan === 1 ? 'Ver el otro' : `Ver los otros ${faltan}`}</button>}
        </div>
      </div>
    </section>
  );
}

/**
 * La hora del día, para ver el lugar con esa luz. Se arrastra, o se le da a pasar el día.
 * @param {{ hour: number, onHour: (h: number) => void, from: number, to: number }} props
 */
export function DayDial({ hour, onHour, from, to }) {
  const [pasa, setPasa] = useState(false);
  const agarre = useRef(false);
  const pon = useRef(onHour);
  pon.current = onHour;
  const r = useMemo(() => spring(hour, (v) => pon.current(v), { k: 60, c: 15 }), []);
  const ir = useCallback((/** @type {number} */ h, ya = false) => r.to(Math.max(from, Math.min(to, h)), ya), [r, from, to]);
  useEffect(() => () => r.stop(), [r]);
  useEffect(() => {
    if (!pasa) return undefined;
    let id = 0;
    let antes = performance.now();
    if (r.value > to - 0.2) ir(from, true);
    const paso = (/** @type {number} */ t) => {
      const h = r.value + ((t - antes) / 1000) * 1.35;
      antes = t;
      ir(h, true);
      if (h >= to) setPasa(false);
      else id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [pasa, r, ir, from, to]);
  const en = (/** @type {import('react').PointerEvent} */ e) => {
    const c = e.currentTarget.getBoundingClientRect();
    return from + Math.max(0, Math.min(1, (e.clientX - c.left - 22) / (c.width - 44))) * (to - from);
  };
  return (
    <div className="dia">
      <button type="button" className="play" aria-label={pasa ? 'Detener' : 'Ver pasar el día'} onClick={() => setPasa(!pasa)}><Icon name={pasa ? 'pause' : 'play'} size={20} /></button>
      <div
        className="sol" tabIndex={0} role="slider" aria-label="Hora del día" aria-valuemin={from} aria-valuemax={to} aria-valuenow={Number(hour.toFixed(1))} aria-valuetext={hourText(hour)} style={vars({ '--t': (hour - from) / (to - from) })}
        onPointerDown={(e) => { setPasa(false); agarre.current = true; e.currentTarget.setPointerCapture(e.pointerId); ir(en(e)); }} onPointerMove={(e) => { if (agarre.current) ir(en(e), true); }} onPointerUp={() => { agarre.current = false; }} onPointerCancel={() => { agarre.current = false; }}
        onKeyDown={(e) => { const d = { ArrowRight: 0.5, ArrowLeft: -0.5, ArrowUp: 0.5, ArrowDown: -0.5 }[e.key]; if (d) { e.preventDefault(); setPasa(false); ir(r.target + d); } }}
      ><span className="sol-p" /><span className="sol-b"><span className="sol-h num">{hourText(hour)}</span></span></div>
    </div>
  );
}

/* ---------- El panel: para el equipo, o para una sola cosa ---------- */

/** Un panel sobre el lugar; en el celular ocupa la parte de abajo. @param {{ children?: ReactNode }} props */
export const PlacePanel = ({ children }) => <section className="vent"><div className="vd">{children}</div></section>;
/** Volver a la lista. @param {{ label: string, onClick: () => void }} props */
export const BackLink = ({ label, onClick }) => <button type="button" className="volv" onClick={onClick}><Icon name="left" />{label}</button>;

/** Qué significa cada color, y se toca para ver solo esos. @param {{ items: { state: Spot['state'], label: string, count: number }[], only: Spot['state'] | null, onOnly: (s: Spot['state'] | null) => void }} props */
export function Legend({ items, only, onOnly }) {
  const COLOR = { match: 'l-visita', dim: 'l-libre', off: 'l-libre', free: 'l-libre', busy: 'l-visita', held: 'l-separado', sold: 'l-vendido' };
  return <div className="ley">{items.map((i) => <button key={i.state} type="button" aria-pressed={only === i.state} onClick={() => onOnly(only === i.state ? null : i.state)}><i className={COLOR[i.state]} />{i.label}<span className="num">{i.count}</span></button>)}</div>;
}

/** Una persona interesada en algo del lugar; el anillo dice qué tan cerca está. @param {{ who: Someone, detail: string, spot: string, near: number, active?: boolean, onActive?: (id: string | null) => void, onPick: () => void }} props */
export function InterestRow({ who, detail, spot, near, active, onActive, onPick }) {
  return <button type="button" className={`vi${active ? ' on' : ''}`} onPointerEnter={() => onActive?.(spot)} onPointerLeave={() => onActive?.(null)} onFocus={() => onActive?.(spot)} onClick={onPick}><span className="cerca" style={vars({ '--c': near })}><Avatar who={who} size={40} /></span><span><b>{who.name}</b><small>{detail}</small></span><b className="num">{spot}</b></button>;
}

/** Cuándo le da el sol, sobre las horas del día. @param {{ label: string, from: number, to: number, start: number, end: number }} props */
export function SunBand({ label, from, to, start, end }) {
  const pct = (/** @type {number} */ h) => ((h - start) / (end - start)) * 100;
  return <div><div className="franja" role="img" aria-label={`${label}: de ${hourText(from)} a ${hourText(to)}`}><i style={{ left: `${pct(from)}%`, width: `${pct(to) - pct(from)}%` }} /></div><div className="fr-t"><b>{label}</b><span className="num">{hourText(from)} a {hourText(to)}</span></div></div>;
}
