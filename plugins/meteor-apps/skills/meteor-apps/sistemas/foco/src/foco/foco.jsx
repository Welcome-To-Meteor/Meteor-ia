/**
 * Foco: una decisión a la vez. La pregunta en una frase, tres salidas y, al lado, cómo quedaría todo con cada una.
 * Son piezas: reciben tus datos y avisan lo que la persona escogió. No guardan nada ni consultan. Cómo se arma: ../App.jsx.
 * @import { ReactNode } from 'react'
 * @import { Someone } from '../kit/vivo.jsx'
 */
import { useEffect, useMemo, useRef } from 'react';
import { Avatar, Icon, reducedMotion, Rolling, spring, useMedia, vars } from '../kit/vivo.jsx';
import './foco.css';

export const money = (/** @type {number} */ n) => `$\u00a0${Math.round(n).toLocaleString('es-CO')}`;

/**
 * La barra de arriba; en el celular, el menú queda abajo, al alcance del pulgar.
 * @param {{ brand: { nombre: string, logo: string | null }, sections: { id: string, label: string, count?: number }[], section: string, onSection: (id: string) => void, status?: ReactNode, onSearch?: () => void, children?: ReactNode }} props
 */
export function FocoFrame({ brand, sections, section, onSection, status, onSearch, children }) {
  return (
    <div className="s-foco">
      <header className="top">
        <span className="marca">{brand.logo ? <img src={brand.logo} alt={brand.nombre} /> : <><i /><span className="mn">{brand.nombre}</span></>}</span>
        <nav aria-label="Secciones">{sections.map((s) => <button key={s.id} type="button" aria-current={s.id === section ? 'page' : undefined} onClick={() => onSection(s.id)}>{s.label}{!!s.count && <span className="num cu">{s.count}</span>}</button>)}</nav>
        <span className="crece" />
        {status && <span className="sale num">{status}</span>}
        {onSearch && <button type="button" className="bt-ic" aria-label="Buscar o hacer" onClick={onSearch}><Icon name="search" /></button>}
      </header>
      {children}
    </div>
  );
}

/** @typedef {{ id: string | number, label: string, size: number, state?: 'waiting' | 'decided' }} StripItem */
/** Todo lo de la jornada en una tira: cada raya es un caso, alta según lo que vale. En color, los que te esperan.
 * @param {{ items: StripItem[], current?: StripItem['id'], onPick: (id: StripItem['id']) => void, children?: ReactNode }} props */
export function Strip({ items, current, onPick, children }) {
  const mayor = Math.max(...items.map((i) => i.size), 1);
  return (
    <div className="reg">
      <div className="reg-l">
        {items.map((i) => {
          const estilo = vars({ '--v': `${(18 + (i.size / mayor) * 82).toFixed(0)}%` });
          if (!i.state) return <span key={i.id} className="ra" data-n={i.label} style={estilo}><i /></span>;
          return <button key={i.id} type="button" className={`ra ${i.state === 'decided' ? 'hecho' : `tu${i.id === current ? ' ya' : ''}`}`} data-n={i.label} aria-label={`${i.label}, ${i.state === 'decided' ? 'decidido' : 'por decidir'}`} disabled={i.state === 'decided'} style={estilo} onClick={() => onPick(i.id)}><i /></button>;
        })}
      </div>
      {children && <p>{children}</p>}
    </div>
  );
}

/** @typedef {{ id: string, label: string, detail: string }} Way */
/**
 * El caso: quién, qué pide, la prueba y las salidas. Con el teclado: 1, 2, 3 o flechas para mirar, Enter para hacerlo.
 * En `title`, lo que va entre asteriscos sale en color: `La Esquina pide *40 cajas*`.
 * @param {{ who: Someone, place: string, title: string, why: string, proof?: ReactNode, ways: Way[], way: string, onWay: (id: string) => void, onDecide: () => void, onMove?: (step: 1 | -1) => void, busy?: boolean, effects: ReactNode }} props
 */
export function Decision({ who, place, title, why, proof, ways, way, onWay, onDecide, onMove, busy, effects }) {
  const ancho = useMedia('(min-width: 900px)');
  const lista = useRef(/** @type {HTMLDivElement | null} */ (null));
  const toque = useRef(/** @type {[number, number] | null} */ (null));
  const actual = useRef({ ways, way, onWay, onDecide, onMove, busy });
  actual.current = { ways, way, onWay, onDecide, onMove, busy };
  useEffect(() => {
    const tecla = (/** @type {KeyboardEvent} */ e) => {
      const a = actual.current;
      const en = /** @type {HTMLElement} */ (document.activeElement);
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(en?.tagName) || document.querySelector('dialog[open]')) return;
      const i = a.ways.findIndex((w) => w.id === a.way);
      const pone = (/** @type {number} */ n) => {
        const w = a.ways[(n + a.ways.length) % a.ways.length];
        a.onWay(w.id);
        /** @type {HTMLElement | undefined} */ (lista.current?.querySelectorAll('.op')[(n + a.ways.length) % a.ways.length])?.focus({ preventScroll: true });
      };
      if (a.ways[Number(e.key) - 1]) a.onWay(a.ways[Number(e.key) - 1].id);
      else if (e.key === 'ArrowDown') { e.preventDefault(); pone(i + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); pone(i - 1); }
      else if (e.key === 'ArrowRight') a.onMove?.(1);
      else if (e.key === 'ArrowLeft') a.onMove?.(-1);
      else if (e.key === 'Enter' && !e.repeat && !a.busy && (en === document.body || en?.matches('.op'))) { e.preventDefault(); a.onDecide(); }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);
  return (
    <div
      className="caso"
      onTouchStart={(e) => { toque.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
      onTouchEnd={(e) => {
        if (!toque.current) return;
        const x = e.changedTouches[0].clientX - toque.current[0];
        const y = e.changedTouches[0].clientY - toque.current[1];
        toque.current = null;
        if (Math.abs(x) > 70 && Math.abs(x) > Math.abs(y) * 1.6) onMove?.(x < 0 ? 1 : -1);
      }}
    >
      <section className="izq">
        <div className="quien"><Avatar who={who} size={44} /><span><b>{who.name}</b><small>{place}</small></span></div>
        <h1>{title.split('*').map((t, i) => (i % 2 ? <em key={i}>{t}</em> : t))}</h1>
        <p className="por">{why}</p>
        {proof}
        <div className="ops" ref={lista} role="radiogroup" aria-label="Qué hacer">
          {ways.map((w, i) => (
            <button
              key={w.id} type="button" className="op" role="radio" aria-checked={w.id === way} tabIndex={w.id === way ? 0 : -1} disabled={busy}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') onWay(w.id); }}
              onClick={() => (ancho && w.id === way ? onDecide() : onWay(w.id))}
            >
              <kbd className="k-tecla num">{i + 1}</kbd><span><b>{w.label}</b><small>{w.detail}</small></span><span className="va">Hacerlo<Icon name="enter" size={16} /></span>
            </button>
          ))}
        </div>
        <button type="button" className="mandar" disabled={busy} onClick={onDecide}>Hacerlo así</button>
      </section>
      <aside className="der" aria-live="polite"><h2>Así quedaría</h2>{effects}</aside>
    </div>
  );
}

/* ---------- La prueba: por qué ---------- */

/** Sus últimos pagos, en días frente a la fecha: arriba de la línea, tarde. @param {{ days: number[], label: string, line?: string }} props */
export function PaymentDots({ days, label, line = 'Día de pago' }) {
  return (
    <figure className="pru">
      <figcaption>{label}</figcaption>
      <div className="pag" role="img" aria-label={`${label}: ${days.map((d) => (d > 0 ? `${d} tarde` : d < 0 ? `${-d} antes` : 'a tiempo')).join(', ')}`}>
        <span className="pag-0"><small>{line}</small></span>
        {days.map((d, i) => <i key={i} className={d > 1 ? 't' : ''} style={vars({ '--x': `${((i + 0.5) / days.length) * 100}%`, '--y': `${50 - Math.max(-10, Math.min(10, d)) * 4.4}%`, '--d': `${i * 28}ms` })} />)}
      </div>
    </figure>
  );
}

/** Lo de siempre frente a lo de hoy: la última barra es la que llama la atención. @param {{ values: number[], label: string }} props */
export function HabitBars({ values, label }) {
  const mayor = Math.max(...values, 1);
  return (
    <figure className="pru">
      <figcaption>{label}</figcaption>
      <div className="hab" role="img" aria-label={`${label}: ${values.join(', ')}`}>{values.map((v, i) => <i key={i} className={i === values.length - 1 ? 't' : ''} style={vars({ '--v': `${(v / mayor) * 100}%`, '--d': `${i * 28}ms` })}><small className="num">{v}</small></i>)}</div>
    </figure>
  );
}

/** Una fila de hechos, el último es el caso de hoy. @param {{ steps: { label: string, detail: string }[], label: string }} props */
export function FactLine({ steps, label }) {
  return <figure className="pru"><figcaption>{label}</figcaption><div className="vec">{steps.map((s, i) => <div key={s.label} className={i === steps.length - 1 ? 't' : ''}><i /><b>{s.label}</b><small>{s.detail}</small></div>)}</div></figure>;
}

/* ---------- Los efectos: cómo quedaría ---------- */

/**
 * Lo que cabe, lleno de cuadritos: lo que ya iba, y en color lo que entra. `truck` le pone la cabina.
 * @param {{ label: string, used: number, added: number, swapped?: number, total: number, unit: string, truck?: boolean }} props
 */
export function Capacity({ label, used, added, swapped = 0, total, unit, truck = false }) {
  const cada = total / 45;
  const [a, b, z] = [used, added, swapped].map((n) => Math.round(n / cada));
  return (
    <section>
      <div className="fil"><span>{label}</span><span className="num"><b><Rolling value={used + added} /></b> de {total} {unit}</span></div>
      <div className={`cam${truck ? '' : ' sola'}`} role="img" aria-label={`${label}: ${used + added} de ${total} ${unit}`}>
        <div className="caj">{Array.from({ length: 45 }, (_, i) => <i key={i} className={i < a ? 'v' : i < a + b - z ? 'n' : i < a + b ? 'n o' : ''} style={vars({ '--r': Math.max(0, i - a) })} />)}</div>
        {truck && <div className="cab"><span /></div>}
      </div>
    </section>
  );
}

/** Cuánto queda, día por día. @param {{ label: string, points: number[], days: string[], max: number, ends: string }} props `max`, el mismo en todas las salidas, para poder comparar */
export function Runway({ label, points, days, max, ends }) {
  const linea = useRef(/** @type {SVGPathElement | null} */ (null));
  const area = useRef(/** @type {SVGPathElement | null} */ (null));
  const en = useRef(points);
  const meta = points.join();
  const r = useMemo(() => ({ de: points, a: points, s: spring(1, () => {}) }), []);
  useEffect(() => {
    const pinta = (/** @type {number} */ t) => {
      en.current = r.a.map((v, i) => (r.de[i] ?? v) + (v - (r.de[i] ?? v)) * t);
      const d = en.current.map((v, i) => `${i ? 'L' : 'M'}${((i / Math.max(1, r.a.length - 1)) * 340).toFixed(1)} ${(92 - (v / Math.max(max, 1)) * 84).toFixed(1)}`).join('');
      linea.current?.setAttribute('d', d);
      area.current?.setAttribute('d', `${d}L340 98L0 98Z`);
    };
    r.s.stop();
    r.de = en.current;
    r.a = points;
    r.s = spring(0, pinta, { k: 200, c: 26 });
    pinta(reducedMotion() ? 1 : 0);
    r.s.to(1);
    return () => r.s.stop();
  }, [meta, max]);
  return (
    <section>
      <div className="fil"><span>{label}</span><span>{ends}</span></div>
      <div className="inv"><svg viewBox="0 -6 340 104" preserveAspectRatio="none" aria-hidden="true"><path ref={area} className="a" /><path ref={linea} className="l" vectorEffect="non-scaling-stroke" /></svg></div>
      <div className="ejes">{days.map((d) => <small key={d}>{d}</small>)}</div>
    </section>
  );
}

/** Una cifra contra su tope; si lo pasa, cambia de color. @param {{ label: string, value: number, limit: number, limitLabel: string, format?: (n: number) => string }} props */
export function Limit({ label, value, limit, limitLabel, format = money }) {
  return (
    <section>
      <div className="fil"><span>{label}</span><b className="num"><Rolling value={value} format={format} /></b></div>
      <div className={`cup${value > limit ? ' pasa' : ''}`} style={vars({ '--v': `${Math.min(100, (value / Math.max(limit, 1)) * 72)}%` })}><i /><span /></div>
      <small className="cup-t num">{limitLabel} {format(limit)}</small>
    </section>
  );
}

/** Cuando no queda nada por decidir. @param {{ title: string, detail?: ReactNode, action?: ReactNode, children?: ReactNode }} props */
export function AllDone({ title, detail, action, children }) {
  return <div className="listo"><h1>{title}</h1>{detail && <p>{detail}</p>}{children}{action}</div>;
}
