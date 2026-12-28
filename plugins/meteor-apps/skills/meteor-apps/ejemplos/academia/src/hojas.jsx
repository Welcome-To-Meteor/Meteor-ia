import { useState } from 'react';
import * as academia from './academia.js';
import { Banner, Button, ConfirmDialog, errorText, Fields, formatTime, Input, List, Loading, Select, useLoad } from './kit/kit.jsx';
import { Avatar, Icon, LookPicker, Sheet } from './kit/vivo.jsx';

/**
 * Las ventanas de la academia. Cada una pide lo suyo y le pasa la acción a `hacer`, que dice cómo salió y cierra si quedó.
 * @typedef {{ que: 'nueva' | 'prueba' | 'cupo' | 'clase' | 'alumno', clase?: number, contacto?: number }} Cual
 * @typedef {{ dia: string, hoy: string, datos?: import('./academia.js').Dia, persona: (c: number) => { id: number, name: string, look: number | null }, busy: boolean, hacer: (f: () => Promise<any>) => Promise<void>, revisar: (c: import('./academia.js').Clase) => void }} Comun
 * @param {Comun & { hoja: Cual | null, onClose: () => void }} props
 */
export function Hoja({ hoja, onClose, ...p }) {
  const clase = p.datos?.clases.find((c) => c.id === hoja?.clase);
  const titulo = { nueva: 'Nueva clase', prueba: 'Clase de prueba', cupo: 'Ocupar un cupo', clase: clase?.data.nombre ?? '', alumno: 'Alumno' };
  return (
    <Sheet open={!!hoja && (!hoja.clase || !!clase)} onClose={onClose} label={hoja ? titulo[hoja.que] : ''}>
      <div className="hoja">
        {hoja?.que !== 'alumno' && <h2>{hoja && titulo[hoja.que]}</h2>}
        {hoja?.que === 'nueva' && <Nueva {...p} />}
        {hoja?.que === 'prueba' && <Prueba {...p} />}
        {hoja?.que === 'cupo' && clase && <Cupo {...p} clase={clase} />}
        {hoja?.que === 'clase' && clase && <Clase {...p} clase={clase} />}
        {hoja?.que === 'alumno' && hoja.contacto && <Alumno {...p} contacto={hoja.contacto} />}
      </div>
    </Sheet>
  );
}

const opcionesDe = (/** @type {Comun['datos']} */ d) => [...(d?.nombres ?? [])].map(([id, name]) => ({ value: String(id), label: name })).sort((a, b) => a.label.localeCompare(b.label, 'es'));

/** @param {Comun} props */
function Nueva({ dia, hacer, busy }) {
  const [f, setF] = useState({ nombre: '', salon: academia.SALONES[0].id, dia, hora: '16:00', minutos: '60', cupo: '6', profesor: '' });
  const [falta, setFalta] = useState(false);
  const campo = (/** @type {keyof typeof f} */ k) => ({ value: f[k], onChange: (/** @type {import('react').ChangeEvent<HTMLInputElement>} */ e) => setF({ ...f, [k]: e.target.value }) });
  const guardar = () => {
    const cupo = Number(f.cupo);
    const mal = !f.nombre.trim() || !f.dia || !f.hora || !(cupo >= 1 && cupo <= 30);
    setFalta(mal);
    if (mal) return;
    const inicio = new Date(`${f.dia}T${f.hora}`);
    hacer(async () => {
      const r = await academia.crearClase({ dia: f.dia, nombre: f.nombre.trim(), salon: f.salon, inicio: inicio.toISOString(), fin: new Date(inicio.getTime() + Number(f.minutos) * 6e4).toISOString(), cupo, profesor: f.profesor.trim() });
      return r.ok ? 'Clase creada.' : { problem: `Ese salón ya tiene a esa hora: ${r.con}.` };
    });
  };
  return (
    <>
      <Fields label="Nueva clase" onSubmit={guardar}>
        <Input label="Clase" maxLength={60} {...campo('nombre')} error={falta && !f.nombre.trim() ? 'Escribe el nombre.' : undefined} />
        <Select label="Salón" value={f.salon} onChange={(salon) => setF({ ...f, salon })} options={academia.SALONES.map((s) => ({ value: s.id, label: s.name }))} />
        <Input label="Día" type="date" {...campo('dia')} error={falta && !f.dia ? 'Elige el día.' : undefined} />
        <Input label="Hora" type="time" step={900} {...campo('hora')} error={falta && !f.hora ? 'Elige la hora.' : undefined} />
        <Select label="Dura" value={f.minutos} onChange={(minutos) => setF({ ...f, minutos })} options={[30, 45, 60, 90, 120].map((n) => ({ value: String(n), label: `${n} minutos` }))} />
        <Input label="Cupos" type="number" min={1} max={30} {...campo('cupo')} error={falta && !(Number(f.cupo) >= 1 && Number(f.cupo) <= 30) ? 'De 1 a 30.' : undefined} />
        <Input label="Profesor, si ya se sabe" maxLength={60} {...campo('profesor')} />
      </Fields>
      <div className="k-actions"><Button busy={busy} onClick={guardar}>Crear la clase</Button></div>
    </>
  );
}

/** Aparta en la agenda de Meteor. @param {Comun} props */
function Prueba({ datos, dia, hoy, hacer, busy }) {
  const [contacto, setContacto] = useState('');
  const [cuando, setCuando] = useState(dia < hoy ? hoy : dia);
  const [hora, setHora] = useState('');
  const [intento] = useState(academia.nuevoIntento);
  const horas = useLoad(() => academia.horasLibres(cuando), [cuando]);
  const libres = (horas.data ?? []).filter((h) => Date.parse(h.starts_at) > Date.now());
  return (
    <>
      <Fields label="Clase de prueba">
        <Select label="Quién" value={contacto} onChange={setContacto} options={opcionesDe(datos)} placeholder="Escoge un contacto" />
        <Input label="Día" type="date" min={hoy} value={cuando} onChange={(e) => { if (e.target.value) { setCuando(e.target.value); setHora(''); } }} />
      </Fields>
      {horas.loading && <Loading lines={1} />}
      {!horas.loading && horas.error && <Banner tone="danger">{errorText(horas.error)}</Banner>}
      {!horas.loading && !horas.error && (!horas.data ? <Banner action={<Button size="sm" variant="secondary" onClick={horas.reload}>Ver de nuevo</Button>}>Meteor sigue buscando las horas libres.</Banner> : libres.length === 0 ? <p className="k-muted">No hay horas libres ese día.</p> : (
        <div className="horas" role="group" aria-label="Horas libres">{libres.map((h) => <Button key={h.starts_at} size="sm" variant={h.starts_at === hora ? 'primary' : 'secondary'} aria-pressed={h.starts_at === hora} onClick={() => setHora(h.starts_at)}>{formatTime(h.starts_at)}</Button>)}</div>
      ))}
      <p className="k-muted">Queda en la agenda de Meteor. Si alguien toma esa hora antes, te lo decimos y no se aparta.</p>
      <div className="k-actions"><Button busy={busy} disabled={!contacto || !hora} onClick={() => hacer(async () => ((await academia.apartarPrueba(Number(contacto), hora, intento)) ? 'Clase de prueba apartada.' : { problem: 'Va en camino. Vuelve a tocar en un momento: no se aparta dos veces.' }))}>Apartar</Button></div>
    </>
  );
}

/** @param {Comun & { clase: import('./academia.js').Clase }} props */
function Cupo({ clase, datos, hacer, busy }) {
  const [contacto, setContacto] = useState('');
  const estan = new Set((datos?.puestos ?? []).filter((x) => x.data.clase === clase.id).map((x) => String(x.data.contacto)));
  return (
    <>
      <p className="k-muted">{clase.data.nombre}, a las {formatTime(clase.data.inicio)}. {estan.size} de {clase.data.cupo} cupos ocupados.</p>
      <Select label="Quién" value={contacto} onChange={setContacto} options={opcionesDe(datos).filter((o) => !estan.has(o.value))} placeholder="Escoge un contacto" />
      <div className="k-actions"><Button busy={busy} disabled={!contacto} onClick={() => hacer(async () => ({ ok: 'Cupo ocupado.', lleno: { problem: 'Se acaba de llenar.' }, ya_esta: { problem: 'Ya está en esta clase.' }, sin_clase: { problem: 'La borraron o la estaban borrando. Si todavía la ves, vuelve a intentarlo.' } })[await academia.ocuparPuesto(clase, Number(contacto), datos?.puestos ?? [])])}>Ocupar el cupo</Button></div>
    </>
  );
}

/** @param {Comun & { clase: import('./academia.js').Clase }} props */
function Clase({ clase, datos, persona, hacer, busy, revisar }) {
  const [minutos, setMinutos] = useState('15');
  const [intento] = useState(academia.nuevoIntento);
  const [confirma, setConfirma] = useState(false);
  const suyos = (datos?.puestos ?? []).filter((x) => x.data.clase === clase.id);
  const material = useLoad(async () => (clase.data.material ? academia.verMaterial(clase) : null), [clase.data.material]);
  const esperando = clase.data.estado === 'por_aprobar';
  return (
    <>
      {esperando && <Banner title="Esperando aprobación" action={<Button size="sm" variant="secondary" busy={busy} onClick={() => revisar(clase)}>Ver si ya respondieron</Button>}>La clase sigue en pie hasta que alguien la apruebe en Meteor.</Banner>}
      <List items={suyos} title={(x) => persona(x.data.contacto).name} action={(x) => <Button size="sm" variant="ghost" busy={busy} onClick={() => hacer(async () => ({ done: `${persona(x.data.contacto).name} salió de la clase.`, undo: await academia.quitarPuesto(clase, x) }))}>Quitar</Button>} />
      <Fields label="Avisar que va tarde">
        <Select label="El profesor va tarde" value={minutos} onChange={setMinutos} options={[5, 10, 15, 20, 30].map((n) => ({ value: String(n), label: `${n} minutos` }))} />
        <Button variant="secondary" busy={busy} onClick={() => hacer(async () => ((await academia.avisarTarde(clase, Number(minutos), intento)) ? 'Le avisamos a tu equipo en Meteor.' : { problem: 'El aviso va en camino. Vuelve a tocar en un momento: no sale dos veces.' }))}>Avisar al equipo</Button>
      </Fields>
      {material.data && <img className="material" src={material.data} alt={`Material de ${clase.data.nombre}`} />}
      <div className="k-actions">
        <Button variant="secondary" busy={busy} onClick={() => hacer(async () => {
          try {
            await academia.ponerMaterial(clase);
            return 'Material guardado.';
          } catch (/** @type {any} */ e) {
            if (e.code === 'cancelled') return undefined; // cerró la ventana sin escoger
            throw e;
          }
        })}><Icon name="file" />{clase.data.material ? 'Cambiar la foto' : 'Foto del material'}</Button>
        {suyos.length === 0 && !esperando && <Button variant="danger" busy={busy} onClick={() => hacer(async () => { const undo = await academia.borrarClase(clase); return undo ? { done: 'Clase borrada.', undo } : { problem: 'Alguien se estaba inscribiendo: no se borró.' }; })}><Icon name="trash" />Borrar</Button>}
        {suyos.length > 0 && !esperando && <Button variant="danger" busy={busy} onClick={() => setConfirma(true)}>Cancelar la clase</Button>}
      </div>
      <ConfirmDialog
        open={confirma} title="¿Pedir que se cancele?" message={`Tiene ${suyos.length} ${suyos.length === 1 ? 'alumno' : 'alumnos'}. Le llega a quien aprueba en Meteor; hasta que responda, la clase sigue. A los alumnos no se les avisa.`} confirmLabel="Pedir aprobación"
        onCancel={() => setConfirma(false)}
        onConfirm={() => { setConfirma(false); hacer(async () => ((await academia.pedirCancelar(clase, suyos.length)) === 'pedida' ? 'Solicitud enviada.' : { problem: 'La solicitud va en camino. Vuelve a tocar en un momento.' })); }}
      />
    </>
  );
}

/** @param {Comun & { contacto: number }} props */
function Alumno({ contacto, persona, datos, hacer, busy }) {
  const quien = persona(contacto);
  const [retrato, setRetrato] = useState(quien.look);
  const hoy = (datos?.puestos ?? []).filter((x) => x.data.contacto === contacto).map((x) => datos?.clases.find((c) => c.id === x.data.clase)).filter((c) => c !== undefined);
  return (
    <>
      <div className="k-actions"><Avatar who={{ ...quien, look: retrato }} size={72} /><h2>{quien.name}</h2></div>
      {hoy.length > 0 ? <List items={hoy} title={(c) => c.data.nombre} detail={(c) => formatTime(c.data.inicio)} /> : <p className="k-muted">No tiene clases el día que estás viendo.</p>}
      <div><p className="k-muted">Escoge un retrato dibujado, si quieres. Sin él se ven sus iniciales.</p><LookPicker value={retrato} onChange={setRetrato} /></div>
      <div className="k-actions"><Button busy={busy} disabled={retrato === null || retrato === quien.look} onClick={() => hacer(async () => { await academia.ponerRetrato(contacto, Number(retrato)); return 'Retrato guardado.'; })}>Guardar</Button></div>
    </>
  );
}
