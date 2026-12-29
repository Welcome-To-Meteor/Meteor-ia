/**
 * Pulso: la operación en vivo. El tiempo es elástico (lo de ahora se ve grande, lo de lejos pequeño) y las personas se ven.
 * Son piezas: reciben tus datos y avisan lo que la persona tocó. No guardan nada ni consultan. Cómo se arma: ../App.jsx.
 * @import { ReactNode, KeyboardEvent as Tecla } from 'react'
 * @import { Someone } from '../kit/vivo.jsx'
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Avatar, AvatarStack, Icon, reducedMotion, Sheet, spring, useMedia, vars } from '../kit/vivo.jsx';
import './pulso.css';

/** Cómo está cada persona. @typedef {'here' | 'coming' | 'unsure' | 'absent'} Presence */
/** @typedef {'blue' | 'pink' | 'green' | 'violet' | 'yellow'} PulsoTone */
/** @typedef {Someone & { id: string | number, state: Presence }} Attendee */
/** `start` y `end`, en minutos desde las 12 de la noche: `minutesOf(iso)`. @typedef {{ id: string | number, room: string, start: number, end: number, title: string, tone: PulsoTone, host?: Someone, people: Attendee[], seats?: number }} DayEvent */
/** @typedef {{ id: string, name: string, detail?: string }} Room */
/** Algo que espera una decisión. `label` es corto; `title` y `detail` explican. @typedef {{ id: string | number, event: string | number, who: Someone, label: string, pill?: string, title: string, detail: ReactNode, yes: string, no: string, good?: boolean }} Need */

export const TONES = /** @type {PulsoTone[]} */ (['blue', 'pink', 'green', 'violet', 'yellow']);
const CLASE = { here: 'llego', coming: 'viene', unsure: 'nosabe', absent: 'falto' };
export const PRESENCE = { here: 'Llegó', coming: 'Viene', unsure: 'Sin confirmar', absent: 'No vino' };
const nombre = (/** @type {Someone} */ p) => p.name.split(' ')[0];

/** Minutos desde las 12 de la noche, en la hora del aparato. @param {string | number | Date} v */
export const minutesOf = (v) => { const d = new Date(v); return d.getHours() * 60 + d.getMinutes(); };
/** «4:12»; con `full`, «4:12 p. m.». @param {number} m @param {boolean} [full] */
export function clock(m, full = false) {
  const t = Math.round(m);
  const h = Math.floor(t / 60) % 24;
  const x = t % 60;
  const doce = ((h + 11) % 12) + 1;
  if (!full) return `${doce}${x ? `:${String(x).padStart(2, '0')}` : ''}`;
  return `${doce}:${String(x).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}
const estado = (/** @type {DayEvent} */ e, /** @type {number} */ now) => (e.end <= now ? 'fue' : e.start <= now ? 'es' : 'sera');

/* ---------- El marco ---------- */

/**
 * La barra de arriba y, en el celular, la barra del pulgar con lo que te necesita en el centro.
 * @param {{ brand: { nombre: string, logo: string | null }, sections: { id: string, label: string, icon: 'day' | 'people' | 'calendar' }[], section: string, onSection: (id: string) => void, time?: string, needs?: Need[], onNeed?: (n: Need) => void, onSearch?: () => void, back?: () => void, children?: ReactNode }} props
 */
export function PulsoFrame({ brand, sections, section, onSection, time, needs = [], onNeed, onSearch, children }) {
  const ancho = useMedia('(min-width: 820px)');
  const [todas, setTodas] = useState(false);
  if (todas && needs.length === 0) setTodas(false);
  const marca = <span className="marca">{brand.logo ? <img src={brand.logo} alt={brand.nombre} /> : <><i />{brand.nombre}</>}</span>;
  const [a, ...resto] = sections;
  const boton = (/** @type {typeof a} */ s) => <button key={s.id} type="button" aria-label={s.label} aria-current={s.id === section ? 'page' : undefined} onClick={() => onSection(s.id)}><Icon name={s.icon} size={22} /></button>;
  if (ancho) {
    return (
      <div className="s-pulso">
        <header className="top">
          {marca}
          <nav aria-label="Secciones">{sections.map((s) => <button key={s.id} type="button" aria-current={s.id === section ? 'page' : undefined} onClick={() => onSection(s.id)}>{s.label}</button>)}</nav>
          <span className="crece" />
          {onSearch && <button type="button" className="lupa" onClick={onSearch}><Icon name="search" size={17} /><span>Buscar o hacer</span><kbd className="k-tecla">⌘K</kbd></button>}
        </header>
        {children}
      </div>
    );
  }
  return (
    <div className="s-pulso">
      <header className="mtop">{marca}<span className="crece" />{time && <span className="num mhora">{time}</span>}{onSearch && <button type="button" className="bt-ic" aria-label="Buscar o hacer" onClick={onSearch}><Icon name="search" size={20} /></button>}</header>
      {children}
      <nav className="mnav" aria-label="Secciones">
        {boton(a)}
        <button type="button" className="deci" disabled={needs.length === 0} onClick={() => (needs.length > 1 ? setTodas(true) : needs[0] && onNeed?.(needs[0]))}>
          {needs.length ? <><AvatarStack people={needs.map((n) => n.who)} max={resto.length > 1 ? 2 : 3} /><span>{needs.length === 1 ? 'Una cosa te necesita' : `${needs.length} te necesitan`}</span></> : <><Icon name="check" /><span>Nada pendiente</span></>}
        </button>
        {resto.map(boton)}
      </nav>
      {/* Con varias se escoge: abrir siempre la primera dejaba las demás sin alcance. */}
      <Sheet open={todas && needs.length > 0} onClose={() => setTodas(false)} label="Te necesitan">
        <div className="nec">
          <h2>Te necesitan</h2>
          {needs.map((n) => <button key={n.id} type="button" onClick={() => { setTodas(false); onNeed?.(n); }}><Avatar who={n.who} size={36} /><span>{n.label}</span></button>)}
        </div>
      </Sheet>
    </div>
  );
}

/**
 * La frase del día: primero cómo va todo y, en color, lo que más te necesita. Es el título de la pantalla.
 * @param {{ calm: string, need?: Need, onNeed?: (n: Need) => void, detail?: ReactNode }} props
 */
export function Headline({ calm, need, onNeed, detail }) {
  return (
    <div className="fr" aria-live="polite">
      <h1>{calm}{' '}{need && <button type="button" className={`enl${need.good ? ' bien' : ''}`} onClick={() => onNeed?.(need)}><Avatar who={need.who} size={null} />{need.label}.</button>}</h1>
      {detail && <p>{detail}</p>}
    </div>
  );
}

/* ---------- El día ---------- */

/** Cuánto pesa cada minuto: una campana alrededor del foco. */
const FUERZA = 3.4;
const ANCHO = 58;
function erf(/** @type {number} */ x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x));
  return x < 0 ? -y : y;
}

/**
 * El día por lugares. Lo de ahora se ve grande; arrastrando la regla, el lente se mueve a otra hora.
 * En el celular son tarjetas: lo que pasa ya, con sus personas, y lo que sigue.
 * @param {{ rooms: Room[], events: DayEvent[], now: number, from: number, to: number, needs?: Need[], onNeed?: (n: Need) => void, open: DayEvent['id'] | null, onOpen: (id: DayEvent['id'] | null) => void, focus?: DayEvent['id'] | null, onPresence?: (e: DayEvent, p: Attendee) => void, renderOpen: (e: DayEvent) => ReactNode }} props
 */
export function Day(props) {
  const ancho = useMedia('(min-width: 820px)');
  return ancho ? <Linea {...props} /> : <Tarjetas {...props} />;
}

/** @param {Parameters<typeof Day>[0]} props */
function Linea({ rooms, events, now, from, to, needs = [], open, onOpen, focus, renderOpen }) {
  const pista = useRef(/** @type {HTMLDivElement | null} */ (null));
  const regla = useRef(/** @type {HTMLDivElement | null} */ (null));
  const linea = useRef(/** @type {HTMLDivElement | null} */ (null));
  const salas = useRef(/** @type {HTMLDivElement | null} */ (null));
  const agarre = useRef(/** @type {{ x: number, f: number, movio: boolean } | null} */ (null));
  const [lejos, setLejos] = useState(false);
  const vivo = useRef({ events, now, from, to });
  vivo.current = { events, now, from, to };

  /** De un minuto a su lugar, entre 0 y 1. */
  const lugar = useCallback((/** @type {number} */ t, /** @type {number} */ foco) => {
    const { from: a, to: b } = vivo.current;
    const f = (/** @type {number} */ x) => x + FUERZA * ANCHO * 0.8862 * erf((x - foco) / ANCHO);
    return (f(Math.max(a - 5, Math.min(b + 5, t))) - f(a - 5)) / (f(b + 5) - f(a - 5));
  }, []);

  const coloca = useCallback((/** @type {number} */ foco) => {
    const p = pista.current;
    if (!p) return;
    const { events: es, now: ya } = vivo.current;
    const w = p.clientWidth;
    const x = (/** @type {number} */ t) => lugar(t, foco) * w;
    const porId = new Map(es.map((e) => [String(e.id), e]));
    for (const el of /** @type {NodeListOf<HTMLElement>} */ (p.querySelectorAll('.bl'))) {
      const e = porId.get(el.dataset.id ?? '');
      if (!e) continue;
      // La que está abierta necesita sitio para sus botones, aunque dure poco.
      const mide = Math.max(el.classList.contains('ab') ? Math.min(440, w) : 6, x(e.end) - x(e.start) - 4);
      const de = Math.min(x(e.start), w - mide);
      const cara = Math.max(7, Math.min(34, (mide - 26) / Math.min(Math.max(e.seats ?? 0, e.people.length, 1), 12) - 3));
      el.style.transform = `translateX(${de.toFixed(1)}px)`;
      el.style.width = `${mide.toFixed(1)}px`;
      el.dataset.t = mide > 250 ? 'l' : mide > 128 ? 'm' : mide > 62 ? 's' : 'xs';
      el.dataset.f = cara > 15 ? 'cara' : 'pto';
      el.style.setProperty('--fs', `${cara.toFixed(1)}px`);
      el.style.setProperty('--va', e.start <= ya && e.end > ya ? `${(((x(ya) - de) / mide) * 100).toFixed(2)}%` : '0%');
    }
    for (const el of /** @type {NodeListOf<HTMLElement>} */ (regla.current?.querySelectorAll('.ho') ?? [])) {
      const t = Number(el.dataset.m);
      el.style.transform = `translateX(${x(t).toFixed(1)}px)`;
      el.style.opacity = t % 60 ? String(Math.max(0, Math.min(1, (x(t + 30) - x(t) - 62) / 14))) : '1';
    }
    const nx = `${x(ya).toFixed(1)}px`;
    if (linea.current) linea.current.style.transform = `translateX(${nx})`;
    p.style.setProperty('--nx', nx);
    if (salas.current) salas.current.style.gridTemplateRows = getComputedStyle(p).gridTemplateRows;
    p.dispatchEvent(new CustomEvent('pulso', { bubbles: true }));
  }, [lugar]);

  const lente = useMemo(() => spring(now + 12, coloca, { k: 120, c: 22 }), [coloca]);
  const mover = useCallback((/** @type {number} */ t, ya = false) => {
    const { now: hoy, from: a, to: b } = vivo.current;
    const va = Math.max(a + 20, Math.min(b - 20, t));
    lente.to(va, ya);
    setLejos(Math.abs(va - hoy) > 37);
  }, [lente]);

  // Si se abre una clase o algo te necesita, el lente va hasta allá; al cerrar, vuelve a ahora.
  const mira = events.find((e) => e.id === (open ?? focus));
  const [ini, fin] = [mira?.start, mira?.end];
  useEffect(() => {
    mover(ini === undefined || fin === undefined ? vivo.current.now + 12 : (ini + fin) / 2);
  }, [ini, fin, mover]);
  useLayoutEffect(() => coloca(lente.value));
  useEffect(() => {
    const p = pista.current;
    if (!p) return undefined;
    const o = new ResizeObserver(() => coloca(lente.value));
    o.observe(p);
    for (const f of p.children) o.observe(f);
    const rueda = (/** @type {WheelEvent} */ e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      mover(lente.target + e.deltaX * 0.16);
    };
    p.addEventListener('wheel', rueda, { passive: false });
    return () => {
      o.disconnect();
      p.removeEventListener('wheel', rueda);
      lente.stop();
    };
  }, [coloca, lente, mover, rooms.length]);

  const minutoEn = (/** @type {number} */ px) => {
    let [a, b] = [from, to];
    for (let i = 0; i < 22; i += 1) {
      const c = (a + b) / 2;
      if (lugar(c, lente.value) * (pista.current?.clientWidth ?? 1) < px) a = c;
      else b = c;
    }
    return a;
  };
  const abierta = events.find((e) => e.id === open);
  const horas = Array.from({ length: Math.floor((to - from) / 30) + 1 }, (_, i) => from + i * 30);
  return (
    <div className="lie" style={vars({ '--filas': rooms.length })}>
      <div className="sas">
        <div className="sas-r" />
        <div className="sas-l" ref={salas}>
          {rooms.map((r) => {
            const suyas = events.filter((e) => e.room === r.id).sort((a, b) => a.start - b.start);
            const en = suyas.find((e) => e.start <= now && e.end > now);
            const sigue = suyas.find((e) => e.start > now);
            return <div className="sa" key={r.id}><b>{r.name}</b><small className="num">{en ? `hasta las ${clock(en.end)}` : sigue ? `libre hasta las ${clock(sigue.start)}` : 'libre'}</small></div>;
          })}
        </div>
      </div>
      <div className="cie">
        <div
          className="regla" ref={regla} tabIndex={0} role="slider" aria-label="Mover el lente por el día" aria-valuemin={from} aria-valuemax={to} aria-valuenow={Math.round(lente.target)} aria-valuetext={clock(lente.target, true)}
          onKeyDown={(e) => { const d = { ArrowRight: 30, ArrowLeft: -30, Home: -1440, End: 1440 }[e.key]; if (d) { e.preventDefault(); mover(lente.target + d); } }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); agarre.current = { x: e.clientX, f: lente.target, movio: false }; }}
          onPointerMove={(e) => {
            const g = agarre.current;
            if (!g) return;
            if (Math.abs(e.clientX - g.x) > 4) g.movio = true;
            if (g.movio) mover(g.f + ((e.clientX - g.x) / (pista.current?.clientWidth ?? 1)) * (to - from) * 0.9);
          }}
          onPointerUp={(e) => { if (agarre.current && !agarre.current.movio) mover(minutoEn(e.clientX - e.currentTarget.getBoundingClientRect().left)); agarre.current = null; }}
        >
          {horas.map((t) => <div key={t} className={`ho${t % 60 ? ' me' : ''}`} data-m={t}><span className="num">{clock(t)}</span></div>)}
        </div>
        <div className={`pista${abierta ? ' con' : ''}`} ref={pista} style={{ gridTemplateRows: rooms.map((r) => (abierta?.room === r.id ? 'minmax(268px, 3fr)' : 'minmax(0, 1fr)')).join(' ') }}>
          {rooms.map((r) => (
            <div className="fi" key={r.id}>
              {events.filter((e) => e.room === r.id).map((e) => (
                <Bloque key={e.id} e={e} now={now} room={r.name} need={needs.find((n) => n.event === e.id)} marcado={focus === e.id} abierto={open === e.id} onToggle={() => onOpen(open === e.id ? null : e.id)}>{open === e.id && renderOpen(e)}</Bloque>
              ))}
            </div>
          ))}
        </div>
        <div className="now" ref={linea}><span className="num">{clock(now)}</span></div>
        <button type="button" className={`vol${lejos && !abierta ? ' ve' : ''}`} tabIndex={lejos && !abierta ? 0 : -1} aria-hidden={!lejos || !!abierta} onClick={() => mover(now + 12)}><Icon name="clock" size={16} />Volver a ahora</button>
      </div>
    </div>
  );
}

/** @param {{ e: DayEvent, now: number, room: string, need?: Need, marcado: boolean, abierto: boolean, onToggle: () => void, children?: ReactNode }} props */
function Bloque({ e, now, room, need, marcado, abierto, onToggle, children }) {
  const libres = Math.max(0, (e.seats ?? 0) - e.people.length);
  return (
    <div
      className={`bl ${estado(e, now)} t-${e.tone}${abierto ? ' ab' : ''}${marcado ? ' se' : ''}`} data-id={e.id} data-t="m" data-f="cara" tabIndex={0} role="button" aria-expanded={abierto} title={abierto ? undefined : `${e.title}, ${clock(e.start)} a ${clock(e.end)}`}
      aria-label={`${e.title}, ${room}, ${clock(e.start, true)}${e.host ? `, con ${e.host.name}` : ''}`}
      onClick={(x) => { if (!(/** @type {HTMLElement} */ (x.target).closest('.de, dialog'))) onToggle(); }}
      onKeyDown={(x) => { if (x.target === x.currentTarget && (x.key === 'Enter' || x.key === ' ')) { x.preventDefault(); onToggle(); } if (x.key === 'Escape' && abierto) onToggle(); }}
    >
      <span className="va" />
      <div className="in">
        <div className="ti"><b>{e.title}</b><span className="hh num">{clock(e.start)} a {clock(e.end)}{e.host && <span> · {nombre(e.host)}</span>}</span></div>
        <div className="qu">{e.host && nombre(e.host)}</div>
        <div className="gen">
          {e.people.map((p) => <span key={p.id} className={`p ${CLASE[p.state]}`}><Avatar who={p} size={null} /></span>)}
          {Array.from({ length: libres }, (_, i) => <span key={`libre-${i}`} className="p libre" />)}
        </div>
      </div>
      {need && <span className={`punto${need.good ? ' bien' : ''}`}><b>{need.pill ?? need.label}</b></span>}
      {abierto && <div className="de">{children}</div>}
    </div>
  );
}

/** Lo de adentro de una clase abierta: quién la da, acciones, y cada persona, que se toca para tomar lista.
 * @param {{ event: DayEvent, room?: string, actions?: ReactNode, onPresence?: (p: Attendee) => void, onSeat?: () => void, children?: ReactNode }} props */
export function EventDetail({ event: e, room, actions, onPresence, onSeat, children }) {
  const libres = Math.max(0, (e.seats ?? 0) - e.people.length);
  return (
    <>
      <div className="de-c">{e.host && <span className="de-p"><Avatar who={e.host} size={24} />{e.host.name}</span>}{room && <span>{room}</span>}<span className="crece" />{actions}</div>
      {children}
      <div className="lis">
        {e.people.map((p) => (
          <button key={p.id} type="button" className={`al ${CLASE[p.state]}`} aria-pressed={p.state === 'here'} disabled={!onPresence} onClick={() => onPresence?.(p)}><Avatar who={p} size={40} /><span>{nombre(p)}<small>{PRESENCE[p.state]}</small></span></button>
        ))}
        {onSeat && Array.from({ length: libres }, (_, i) => <button key={i} type="button" className="al libre" onClick={onSeat}><i><Icon name="plus" /></i><span>Cupo libre<small>Ocupar</small></span></button>)}
      </div>
    </>
  );
}

/** @param {Parameters<typeof Day>[0]} props */
function Tarjetas({ rooms, events, now, needs = [], onNeed, open, onOpen, onPresence, renderOpen }) {
  const sala = (/** @type {string} */ id) => rooms.find((r) => r.id === id)?.name ?? '';
  const ya = events.filter((e) => e.start <= now && e.end > now).sort((a, b) => a.end - b.end);
  const sigue = events.filter((e) => e.start > now).sort((a, b) => a.start - b.start);
  const fueron = events.filter((e) => e.end <= now).length;
  const abierta = events.find((e) => e.id === open);
  return (
    <>
      <div className="mts">
        {ya.map((e) => {
          const need = needs.find((n) => n.event === e.id);
          return (
            <article key={e.id} className={`mt t-${e.tone}`} style={vars({ '--va': `${(((now - e.start) / (e.end - e.start)) * 100).toFixed(1)}%` })}>
              <span className="va" />
              <button type="button" className="mt-t" aria-label={`Abrir ${e.title}`} onClick={() => onOpen(e.id)}><span><small>{sala(e.room)}</small><strong>{e.title}</strong></span><span className="num mt-f">{Math.max(1, Math.round(e.end - now))}<small>min</small></span></button>
              <div className="mt-g" style={vars({ '--n': e.people.length % 5 === 1 && e.people.length > 1 ? 6 : 5 })}>
                {e.people.map((p) => <button key={p.id} type="button" className={CLASE[p.state]} aria-pressed={p.state === 'here'} aria-label={`${p.name}: ${PRESENCE[p.state]}`} disabled={!onPresence} onClick={() => { navigator.vibrate?.(8); onPresence?.(e, p); }}><Avatar who={p} size={null} /><small>{nombre(p)}</small></button>)}
              </div>
              <div className="mt-p">{e.host && <><Avatar who={e.host} size={26} /><span>{e.host.name}</span></>}<span className="crece" /><b className="num">{e.people.filter((p) => p.state === 'here').length} de {e.people.length}</b></div>
              {need && <button type="button" className={`mt-v${need.good ? ' bien' : ''}`} onClick={() => onNeed?.(need)}>{need.label}<Icon name="right" size={16} /></button>}
            </article>
          );
        })}
      </div>
      {ya.length === 0 && <p className="sua mt-0">Ahora no hay nada en curso.</p>}
      {sigue.length > 0 && <h3>Sigue</h3>}
      <div className="sig">
        {sigue.slice(0, 7).map((e, i) => (
          <button key={e.id} type="button" className={`t-${e.tone}`} style={vars({ '--k': Math.max(0, 1 - i / 6) })} onClick={() => onOpen(e.id)}>
            <b className="num">{clock(e.start)}</b><span>{e.title}<small>{sala(e.room)}{e.host && ` · ${nombre(e.host)}`}</small></span>
            <span className="mini"><AvatarStack people={e.people} size={24} max={4} />{e.people.length > 4 && <small className="num">+{e.people.length - 4}</small>}</span>
          </button>
        ))}
      </div>
      {fueron > 0 && <p className="sua fuef">Ya terminaron {fueron}.</p>}
      <Sheet open={!!abierta} onClose={() => onOpen(null)} label={abierta?.title ?? ''}>
        {abierta && <div className={`hc t-${abierta.tone}`}><small className="num">{clock(abierta.start, true)} · {sala(abierta.room)}</small><h2>{abierta.title}</h2>{renderOpen(abierta)}</div>}
      </Sheet>
    </>
  );
}

/* ---------- Lo que te necesita ---------- */

/** Las decisiones pendientes, siempre a la mano, y a la derecha lo último que pasó. @param {{ needs: Need[], onNeed: (n: Need) => void, onPoint?: (n: Need | null) => void, last?: ReactNode }} props */
export function NeedsBar({ needs, onNeed, onPoint, last }) {
  const ancho = useMedia('(min-width: 820px)');
  if (!ancho) return null;
  return (
    <footer className="pie">
      <span className="pie-t">Te necesitan</span>
      <div className="char">
        {needs.map((n) => <button key={n.id} type="button" className={`ch${n.good ? ' bien' : ''}`} onPointerEnter={() => onPoint?.(n)} onPointerLeave={() => onPoint?.(null)} onClick={() => onNeed(n)}><Avatar who={n.who} size={28} /><span>{n.label}</span></button>)}
        {needs.length === 0 && <span className="ch lib"><Icon name="check" size={16} />Nada pendiente</span>}
      </div>
      <span className="crece" />
      {last && <span className="feed"><i />{last}</span>}
    </footer>
  );
}

/**
 * La decisión, al lado de la clase de la que habla; en el celular, en una hoja. Dice qué pasa, y ofrece hacerlo o no.
 * @param {{ need: Need | null, busy?: boolean, onYes: (n: Need) => void, onNo: (n: Need) => void, onClose: () => void }} props
 */
export function NeedCard({ need, busy, onYes, onNo, onClose }) {
  const ancho = useMedia('(min-width: 820px)');
  const caja = useRef(/** @type {HTMLDivElement | null} */ (null));
  const id = need?.event;
  useLayoutEffect(() => {
    const g = caja.current;
    if (!g || !ancho || id === undefined) return undefined;
    const ubica = () => {
      const b = document.querySelector(`.bl[data-id="${CSS.escape(String(id))}"]`);
      const r = b?.getBoundingClientRect() ?? new DOMRect(window.innerWidth / 2, window.innerHeight / 2, 0, 0);
      const centro = r.left + Math.min(r.width / 2, 200);
      const x = Math.max(16, Math.min(window.innerWidth - g.offsetWidth - 16, centro - g.offsetWidth / 2));
      const abajo = r.top - g.offsetHeight - 14 < 70;
      g.style.left = `${x}px`;
      g.style.top = `${abajo ? Math.min(r.bottom + 12, window.innerHeight - g.offsetHeight - 16) : r.top - g.offsetHeight - 12}px`;
      g.style.setProperty('--px', `${Math.max(22, Math.min(g.offsetWidth - 22, centro - x))}px`);
      g.dataset.ab = String(abajo);
    };
    ubica();
    /** @type {HTMLElement | null} */ (g.querySelector('.b1'))?.focus({ preventScroll: true });
    if (!reducedMotion()) g.animate?.([{ opacity: 0, transform: 'translateY(8px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,1.3,.4,1)' });
    window.addEventListener('pulso', ubica);
    window.addEventListener('resize', ubica);
    return () => {
      window.removeEventListener('pulso', ubica);
      window.removeEventListener('resize', ubica);
    };
  }, [id, ancho]);
  const dentro = need && (
    <>
      <div className="gl-c"><Avatar who={need.who} size={48} /><div><h2>{need.title}</h2><p>{need.detail}</p></div></div>
      <div className="gl-b"><button type="button" className="b1" disabled={busy} onClick={() => onYes(need)}>{need.yes}</button><button type="button" className="b2" disabled={busy} onClick={() => onNo(need)}>{need.no}</button></div>
    </>
  );
  if (!ancho) return <Sheet open={!!need} onClose={onClose} label={need?.title ?? ''}><div className="gl en">{dentro}</div></Sheet>;
  if (!need) return null;
  return (
    <div className="gl" ref={caja} role="dialog" aria-label={need.title} onKeyDown={(/** @type {Tecla} */ e) => e.key === 'Escape' && onClose()}>
      {dentro}
      <button type="button" className="gl-x" aria-label="Cerrar" onClick={onClose}><Icon name="close" size={16} /></button>
    </div>
  );
}

/* ---------- Las personas ---------- */

/** El ritmo de alguien: una barra por semana, de 0 a 1; en cero, un punto. Lo reciente va más fuerte. @param {{ weeks: number[] }} props */
export function Rhythm({ weeks }) {
  return <span className="rit" aria-hidden="true">{weeks.map((v, i) => <i key={i} className={v ? (i >= weeks.length - 3 ? 'n' : '') : 'v'} style={v ? { height: `${Math.round(v * 100)}%` } : undefined} />)}</span>;
}

/** @typedef {Someone & { id: string | number, tone: PulsoTone, detail: string, weeks: number[], note?: ReactNode, alert?: boolean }} PersonRow */
/**
 * Las personas en grupos que dicen algo («Se están yendo»), cada una con su ritmo. Se escogen varias para hacer algo con todas.
 * @param {{ groups: { id: string, label: string, people: PersonRow[] }[], onOpen: (p: PersonRow) => void, bulk?: { label: string, run: (ids: PersonRow['id'][]) => void }, empty?: ReactNode, action?: ReactNode }} props
 */
export function PeopleList({ groups, onOpen, bulk, empty, action }) {
  const [grupo, setGrupo] = useState(groups[0]?.id);
  const [busca, setBusca] = useState('');
  const [escogidas, setEscogidas] = useState(/** @type {Set<PersonRow['id']>} */ (new Set()));
  const plano = (/** @type {string} */ s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const todas = groups.reduce((a, g) => (g.people.length > a.length ? g.people : a), /** @type {PersonRow[]} */ ([]));
  const ver = busca.trim() ? todas.filter((p) => plano(p.name).includes(plano(busca.trim()))) : (groups.find((g) => g.id === grupo) ?? groups[0])?.people ?? [];
  const alternar = (/** @type {PersonRow['id']} */ id) => setEscogidas((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  return (
    <main className="per">
      <div className="per-c">
        <div className="gru" role="group" aria-label="Grupos">{groups.map((g) => <button key={g.id} type="button" aria-pressed={!busca && g.id === grupo} onClick={() => { setGrupo(g.id); setBusca(''); }}>{g.label}<span className="num">{g.people.length}</span></button>)}</div>
        <label className="per-b"><Icon name="search" size={17} /><input type="search" placeholder="Buscar por nombre" aria-label="Buscar por nombre" value={busca} onChange={(e) => setBusca(e.target.value)} /></label>
        {action}
      </div>
      <div>
        {ver.slice(0, 100).map((p) => (
          <div key={p.id} className={`pe t-${p.tone}${escogidas.has(p.id) ? ' si' : ''}`}>
            {bulk ? <button type="button" className="pe-m" role="checkbox" aria-checked={escogidas.has(p.id)} aria-label={`Escoger a ${p.name}`} onClick={() => alternar(p.id)}><Avatar who={p} size={44} /><i><Icon name="check" size={16} /></i></button> : <span className="pe-m"><Avatar who={p} size={44} /></span>}
            <button type="button" className="pe-a" onClick={() => onOpen(p)}><span className="pe-n">{p.name}<small>{p.detail}</small></span><Rhythm weeks={p.weeks} /><span className={`pe-e${p.alert ? ' baja' : ''}`}>{p.note}</span></button>
          </div>
        ))}
        {ver.length === 0 && <div className="nada">{busca ? <><h2>Nadie con ese nombre</h2><p className="sua">Busca por nombre o apellido.</p></> : empty}</div>}
      </div>
      {bulk && escogidas.size > 0 && (
        <div className="multi">
          <AvatarStack people={todas.filter((p) => escogidas.has(p.id))} />
          <b className="num">{escogidas.size === 1 ? '1 persona' : `${escogidas.size} personas`}</b>
          <button type="button" className="b1" onClick={() => { bulk.run([...escogidas]); setEscogidas(new Set()); }}>{bulk.label}</button>
          <button type="button" className="bt-ic" aria-label="Quitar la selección" onClick={() => setEscogidas(new Set())}><Icon name="close" /></button>
        </div>
      )}
    </main>
  );
}

/** La ficha de una persona, con su ritmo en grande. @param {{ person: PersonRow, back: string, onBack: () => void, title: string, hint: string, months: string[], actions?: ReactNode, children?: ReactNode }} props */
export function PersonPage({ person: p, back, onBack, title, hint, months, actions, children }) {
  return (
    <main className="per">
      <button type="button" className="volv" onClick={onBack}><Icon name="left" />{back}</button>
      <div className={`fic t-${p.tone}`}>
        <div className="fic-c"><Avatar who={p} size={104} /><div><h1>{p.name}</h1><p>{p.detail}</p></div><span className="crece" /><div className="fic-b">{actions}</div></div>
        <section className="fic-r"><h2>{title}</h2><p className="sua">{hint}</p><Rhythm weeks={p.weeks} /><div className="eje">{months.map((m) => <span key={m}>{m}</span>)}</div></section>
        {children}
      </div>
    </main>
  );
}
