/**
 * Bolsillo: nace en el celular. Una sola escena con la próxima hora, un gesto para confirmar, y el avance dibujado con lo propio del oficio.
 * Son piezas: reciben tus datos y avisan lo que la persona hizo. No guardan nada ni consultan. Cómo se arma: ../App.jsx.
 * @import { ReactNode } from 'react'
 * @import { Someone, IconName } from '../kit/vivo.jsx'
 */
import { useMemo, useRef, useState } from 'react';
import { Avatar, Icon, reducedMotion, Sheet, spring, useMedia, vars } from '../kit/vivo.jsx';
import './bolsillo.css';

const vibra = (/** @type {number} */ n) => { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(n); };
const coma = (/** @type {number} */ n) => String(n).replace('.', ',');

/** @typedef {{ id: string, label: string, icon: IconName, view: ReactNode }} PocketTab */
/**
 * En el celular, una cosa a la vez: la escena o una pestaña. En el computador, la escena queda a la izquierda.
 * @param {{ brand: { nombre: string }, me: Someone, moment: ReactNode, home?: { label: string, icon: IconName }, tabs: PocketTab[], tab: string | null, onTab: (id: string | null) => void, children?: ReactNode }} props `tab` en `null` es la escena
 */
export function PocketFrame({ brand, me, moment, home = { label: 'Hoy', icon: 'day' }, tabs, tab, onTab, children }) {
  const ancho = useMedia('(min-width: 900px)');
  const actual = tabs.find((t) => t.id === tab) ?? (ancho ? tabs[0] : null);
  return (
    <div className="s-bolsillo">
      {(ancho || !actual) && moment}
      {actual && <main className="lado2" key={actual.id}>{!ancho && <header className="mini"><span className="marca">{brand.nombre}</span><span className="crece" /><Avatar who={me} size={34} /></header>}{actual.view}</main>}
      <nav className="nav" aria-label="Secciones">
        {!ancho && <button type="button" aria-label={home.label} aria-current={!actual ? 'page' : undefined} onClick={() => onTab(null)}><Icon name={home.icon} size={21} /><span>{home.label}</span></button>}
        {tabs.map((t) => <button key={t.id} type="button" aria-label={t.label} aria-current={t.id === actual?.id ? 'page' : undefined} onClick={() => onTab(t.id)}><Icon name={t.icon} size={21} /><span>{t.label}</span></button>)}
      </nav>
      {children}
    </div>
  );
}

/**
 * La próxima hora, enorme, sobre una imagen. Abajo van los gestos: `SlideToConfirm`, o `Pass` cuando ya confirmó.
 * @param {{ brand: { nombre: string }, me: Someone, day: string, hour: string, title: string, place: string, image: { light: string, dark: string }, near?: boolean, children?: ReactNode }} props `near` acerca la imagen
 */
export function Moment({ brand, me, day, hour, title, place, image, near, children }) {
  return (
    <section className={`esc${near ? ' voy' : ''}`}>
      <img className="foto de-dia" src={image.light} alt="" draggable={false} />
      <img className="foto de-noche" src={image.dark} alt="" draggable={false} />
      <div className="vel" />
      <header><span className="marca">{brand.nombre}</span><span className="crece" /><Avatar who={me} size={38} /></header>
      <div className="gran"><p>{day}</p><h1 className="num">{hour}</h1><div className="q"><b>{title}</b><span>{place}</span></div></div>
      {children}
    </section>
  );
}

/** Deslizar para confirmar. También sirve un toque, o Enter. @param {{ note?: string, label: string, onConfirm: () => void, other?: ReactNode }} props */
export function SlideToConfirm({ note, label, onConfirm, other }) {
  const caja = useRef(/** @type {HTMLDivElement | null} */ (null));
  const texto = useRef(/** @type {HTMLSpanElement | null} */ (null));
  const desde = useRef(/** @type {number | null} */ (null));
  const listo = useRef(false);
  const tope = () => (caja.current?.clientWidth ?? 260) - 74;
  const r = useMemo(() => spring(0, (v) => {
    caja.current?.style.setProperty('--x', `${v}px`);
    if (texto.current) texto.current.style.opacity = String(Math.max(0, 1 - (v / tope()) * 1.7));
  }, { k: 260, c: 24 }), []);
  const fin = () => {
    if (listo.current) return;
    listo.current = true;
    r.to(tope());
    vibra(14);
    window.setTimeout(onConfirm, reducedMotion() ? 0 : 240);
  };
  const suelta = (/** @type {number} */ x) => {
    if (desde.current === null) return;
    const d = x - desde.current;
    desde.current = null;
    if (d > tope() * 0.62 || Math.abs(d) < 4) fin();
    else r.to(0);
  };
  return (
    <div className="acc">
      {note && <p className="num">{note}</p>}
      <div className="des" ref={caja}>
        <i className="des-r" /><span className="des-t" ref={texto} aria-hidden="true">{label}</span>
        <button
          type="button" className="des-b" aria-label={label}
          onPointerDown={(e) => { desde.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (desde.current !== null) r.to(Math.max(0, Math.min(tope(), e.clientX - desde.current)), true); }}
          onPointerUp={(e) => suelta(e.clientX)} onPointerCancel={() => { desde.current = null; r.to(0); }}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fin(); } }}
        ><Icon name="right" size={24} /></button>
      </div>
      {other}
    </div>
  );
}

/** Lo que queda después de confirmar: el pase y, si quieres, qué hacer mientras tanto. @param {{ title: string, detail: string, action?: ReactNode, next?: { title: string, detail: string, onOpen: () => void } }} props */
export function Pass({ title, detail, action, next }) {
  return (
    <div className="pase">
      <div className="pase-a"><span className="ok"><Icon name="check" size={22} /></span><div><b>{title}</b><span>{detail}</span></div>{action}</div>
      {next && <button type="button" className="nota" onClick={next.onOpen}><span><b>{next.title}</b><small>{next.detail}</small></span><i><Icon name="play" size={20} /></i></button>}
    </div>
  );
}
/** El botón discreto de la escena. @param {{ onClick: () => void, children: ReactNode }} props */
export const QuietButton = ({ onClick, children }) => <button type="button" className="bt" onClick={onClick}>{children}</button>;

/** Escoger otra hora, en una hoja. @param {{ open: boolean, title: string, detail: string, options: { id: string, label: string, detail: string, who?: Someone }[], confirm: string, busy?: boolean, onPick: (id: string) => void, onClose: () => void }} props */
export function PickSheet({ open, title, detail, options, confirm, busy, onPick, onClose }) {
  const [cual, setCual] = useState(options[0]?.id);
  const elegida = options.some((o) => o.id === cual) ? cual : options[0]?.id;
  return (
    <Sheet open={open} onClose={onClose} label={title}>
      <div className="no">
        <h2>{title}</h2><p>{detail}</p>
        <div className="rep" role="radiogroup" aria-label={title}>
          {options.map((o) => <button key={o.id} type="button" role="radio" aria-checked={o.id === elegida} onClick={() => setCual(o.id)}>{o.who && <Avatar who={o.who} size={50} />}<span><b>{o.label}</b><small>{o.detail}</small></span><i /></button>)}
        </div>
        <button type="button" className="b1" disabled={busy || !elegida} onClick={() => elegida && onPick(elegida)}>{confirm}</button>
      </div>
    </Sheet>
  );
}

/* ---------- Hacer ---------- */

/** Un disco: cuánto pesa, su color y su alto frente al más grande. */
const DISCOS = /** @type {[number, string, number][]} */ ([[25, '#e0364a', 1], [20, '#2747e8', 1], [15, '#e9c31e', 0.88], [10, '#17996b', 0.76], [5, '#f1f1f4', 0.58], [2.5, '#5d6473', 0.46], [1.25, '#8f96a3', 0.36]]);
/** Los discos de un lado de la barra para ese peso. @param {number} kg @param {number} [bar] */
export function plates(kg, bar = 20) {
  let r = (kg - bar) / 2;
  const salen = [];
  for (const d of DISCOS) while (r >= d[0] - 0.001) { salen.push(d); r -= d[0]; }
  return salen;
}

/** @typedef {{ reps: number, weight: number }} SetDone */
/**
 * Entrenar con una mano: la barra se carga de verdad al arrastrar, y el círculo cuenta las repeticiones.
 * @param {{ title: string, detail: string, weight: number, onWeight: (kg: number) => void, done: SetDone[], sets: number, target: number, onSet: (s: SetDone) => void, min?: number, max?: number, step?: number }} props
 */
export function LiftSet({ title, detail, weight, onWeight, done, sets, target, onSet, min = 20, max = 180, step = 2.5 }) {
  const [reps, setReps] = useState(0);
  const agarre = useRef(/** @type {[number, number] | null} */ (null));
  const pon = (/** @type {number} */ kg) => { const v = Math.max(min, Math.min(max, kg)); if (v !== weight) { vibra(5); onWeight(v); } };
  const completo = done.length >= sets;
  const contar = () => {
    vibra(12);
    if (reps + 1 < target) { setReps(reps + 1); return; }
    onSet({ reps: target, weight });
    setReps(0);
  };
  return (
    <section className="hac gym">
      <div className="pt">
        <div><h2>{title}</h2><p>{detail}</p></div>
        <div className="mm"><button type="button" aria-label={`Quitar ${coma(step)} kilos`} onClick={() => pon(weight - step)}><Icon name="minus" size={22} /></button><button type="button" aria-label={`Poner ${coma(step)} kilos`} onClick={() => pon(weight + step)}><Icon name="plus" size={22} /></button></div>
      </div>
      <div
        className="peso" tabIndex={0} role="slider" aria-label="Peso" aria-valuemin={min} aria-valuemax={max} aria-valuenow={weight} aria-valuetext={`${coma(weight)} kilos`}
        onKeyDown={(e) => { const d = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step }[e.key]; if (d) { e.preventDefault(); pon(weight + d); } }}
        onPointerDown={(e) => { agarre.current = [e.clientX, weight]; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (agarre.current) pon(agarre.current[1] + Math.round((e.clientX - agarre.current[0]) / 16) * step); }}
        onPointerUp={() => { agarre.current = null; }} onPointerCancel={() => { agarre.current = null; }}
      >
        <h1 className="num">{coma(weight)}<small>kg</small></h1>
        <div className="bar"><i className="ej" /><div className="dis">{plates(weight, min).map(([p, c, t], i) => <span key={`${i}-${p}`} data-p={p} style={vars({ '--c': c, '--t': t })}><b className="num">{coma(p)}</b></span>)}</div><i className="tope" /></div>
      </div>
      <div className="ser">{Array.from({ length: sets }, (_, i) => <span key={i} className={i < done.length ? 'ya' : i === done.length ? 'es' : ''}><b className="num">{i < done.length ? done[i].reps : i === done.length ? reps : target}</b><small className="num">{coma(i < done.length ? done[i].weight : weight)} kg</small></span>)}</div>
      <button type="button" className="con" aria-label={completo ? 'Series completas' : `Contar una repetición: van ${reps} de ${target}`} disabled={completo} onClick={contar} style={vars({ '--p': completo ? 100 : (reps / target) * 100 })}><span><b className="num">{completo ? sets : reps}</b><small>{completo ? 'series' : `de ${target}`}</small></span></button>
    </section>
  );
}

/* ---------- Avance ---------- */

/** @typedef {{ id: string | number, name: string, note: string, parts: { size: number, color: string }[] }} Stack */
/**
 * El avance, construido con las cosas mismas: cada columna es una pila de partes. Se toca una para leerla.
 * @param {{ title: ReactNode, detail: string, stacks: Stack[], children?: ReactNode }} props
 */
export function StackChart({ title, detail, stacks, children }) {
  const [cual, setCual] = useState(stacks.length - 1);
  const alto = Math.max(...stacks.map((s) => s.parts.reduce((n, p) => n + p.size, 0)), 1);
  const vista = stacks[Math.min(cual, stacks.length - 1)];
  return (
    <section className="av">
      <h2 className="g">{title}</h2><p className="s">{detail}</p>
      <div className="tor" style={{ gridTemplateColumns: `repeat(${stacks.length}, minmax(0, 1fr))` }}>
        {stacks.map((s, i) => <button key={s.id} type="button" className={i === cual ? 'on' : ''} aria-label={`${s.name}. ${s.note}`} aria-pressed={i === cual} onClick={() => setCual(i)}>{s.parts.map((p, j) => <i key={j} style={vars({ '--c': p.color, '--h': (p.size / alto) * 26.25, '--i': `${i * 40 + j * 60}ms` })} />)}</button>)}
      </div>
      {vista && <div className="cu" aria-live="polite"><b className="num">{vista.name}</b><span>{vista.note}</span></div>}
      {children}
    </section>
  );
}

/** La semana en siete puntos: más grande, más hiciste. @param {{ title: string, values: number[], days?: string[], unit: string }} props */
export function WeekDots({ title, values, days = ['L', 'M', 'M', 'J', 'V', 'S', 'D'], unit }) {
  const mayor = Math.max(...values, 1);
  return <div className="sem"><h3>{title}</h3><div role="img" aria-label={values.map((v, i) => `${days[i]}: ${v} ${unit}`).join(', ')}>{values.map((v, i) => <span key={i}><i style={vars({ '--mide': Math.sqrt(v / mayor) })}><b className="num">{v || ''}</b></i><small>{days[i]}</small></span>)}</div></div>;
}
