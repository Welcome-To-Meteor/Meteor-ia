# La marca y las piezas

La app tiene la cara de la empresa, no la de Meteor. Para una pantalla con más que listas y formularios, parte de un sistema: `sistemas/LEEME.md`, en la carpeta de la skill.

## 1. La marca, en `marca.json`

```json
{ "nombre": "Corchea", "sistema": "pulso", "color": "#7A2E3A", "letra": "", "logo": "logo.svg" }
```

- `nombre` y `sistema` son obligatorios. `sistema`: `pulso`, `foco`, `bolsillo` o `lugar`; pone los fondos, la letra y las curvas. Lo vacío lo pone el sistema.
- `color`: el de la empresa. Se usa poco y con intención: la acción principal y lo que necesita atención. No pintes bloques enteros con él.
- `letra`: `instrument-sans`, `geist`, `host-grotesk`, `onest`, `hanken` o `sistema` (la del aparato, no pesa). Van dentro del paquete, con licencia abierta. Otra: `{ "nombre": "Mi Letra", "archivo": "letras/mi-letra.woff2" }`, en .woff2 o .woff, y solo si la persona tiene la licencia para web.
- `logo`: un archivo en `public/`. `logo_oscuro`, si el logo no se ve sobre fondo oscuro.
- **Colores que no se leen:** se corrige el tono, se conserva el matiz y lo avisa `npm run probar`. Cuéntaselo a la persona. No lo pelees en el CSS.
- **¿La cuenta ya tiene su marca?** Pídele a la persona lo que ve en Empresa › ADN de marca: nombre, colores y letras. Si te da el ADN en JSON, guárdalo en `meteor/adn.json` y corre `npm run marca -- --desde meteor/adn.json`. El sistema lo sigues escogiendo tú.

## 2. Las pantallas

Todo sale de `./kit/kit.jsx`. No cambies `src/kit/` ni `src/marca/`.

```jsx
import { marca } from './marca/marca.js';
export const App = () => <Platform brand={marca} screens={[
  { id: 'hoy', label: 'Hoy', icon: <Icon name="day" />, view: <Hoy /> },
  { id: 'citas', label: 'Citas', view: <Citas /> },
]} />;
```

`Platform` pone la marca y el menú, espera a Meteor y aplica su tema claro u oscuro y su idioma. En el celular el menú queda abajo. Cada `view` es un componente que devuelve una `Page`. Si armas tu propio marco, `useMeteor()` dice `cargando`, `lista` o `sin-conexion`: pide datos solo con `lista`.

## 3. Una pantalla

```jsx
function Citas() {
  const [sede, setSede] = useState('norte');
  const citas = useLoad(() => listar({ sede }), [sede]); // lee al abrir y cuando cambia algo de la lista
  const { run, busy, toast } = useAction();              // corre una acción y dice cómo salió

  const columnas = [
    { key: 'cliente', header: 'Cliente' },               // la primera es el título de la fila en el celular
    { key: 'total', header: 'Total', align: 'right', render: (r) => `$ ${r.data.total.toLocaleString('es')}` },
    { key: 'accion', header: '', render: (r) => <Button size="sm" variant="ghost" busy={busy} onClick={() => borrar(r)}>Borrar</Button> },
  ];
  const borrar = async (r) => {
    await run(async () => ({ done: 'Cita borrada.', undo: async () => { await devolver(r); await citas.reload(); } })); // con «Deshacer»
    await citas.reload();
  };
  const traerMas = () => run(async () => {
    const otra = await listar({ sede, cursor: citas.data.next_cursor });
    citas.setData((antes) => ({ ...otra, data: [...antes.data, ...otra.data] }));
  });

  return (
    <Page title="Citas" actions={<Button>Nueva cita</Button>}>
      <Load from={citas} empty={<EmptyState title="No hay citas" description="Guarda la primera." />}>
        {(pagina) => <Table caption="Citas" rows={pagina.data} columns={columnas} onMore={pagina.next_cursor ? traerMas : undefined} />}
      </Load>
      {toast}
    </Page>
  );
}
```

- `Load` muestra cargando, error con «Reintentar», vacío o los datos. Decide si está vacío por la lista; para otra regla, `isEmpty={(d) => …}`.
- `run` entiende un texto (salió bien), `{ done, undo }` (se puede deshacer), `{ problem: 'Ya está tomada.' }` (no se pudo) o nada. Los errores de Meteor los explica solo. Un segundo toque no la corre dos veces.
- **Deshacer antes que preguntar.** `ConfirmDialog` va solo si no hay vuelta atrás o sale de la app: `<ConfirmDialog open={…} tone="danger" title="¿Cancelar la clase?" message="…" confirmLabel="Cancelarla" onConfirm={…} onCancel={…} />`.

## Las piezas

| Para | Escribe |
|---|---|
| Botón | `<Button onClick={guardar} busy={busy}>Guardar</Button>`. `variant`: `primary` (uno por pantalla), `secondary`, `ghost`, `danger`. `size="sm"` en filas |
| Campos | `<Fields label="Nueva cita" onSubmit={guardar}>…</Fields>`: van en fila, y en el celular uno debajo del otro. Enter envía |
| Texto, número, fecha, hora | `<Input label="Día" type="date" value={dia} onChange={(e) => setDia(e.target.value)} error={falta ? 'Elige el día.' : undefined} />`. También `Textarea`. Fecha y hora juntas: `type="datetime-local"`. En el celular abre el selector del aparato: no dibujes uno |
| Elegir uno | `<Select label="Sede" value={sede} onChange={setSede} options={[{ value: 'n', label: 'Norte' }]} />`. Con más de cinco trae buscador. `placeholder` deja volver a «ninguna» |
| Sí o no | `<Checkbox label="Pagada" checked={pagada} onChange={setPagada} />` |
| Tabla | Abajo |
| Lista corta | `<List items={filas} title={(x) => x.data.nombre} detail={(x) => x.data.notas} action={(x) => <Button size="sm">Ver</Button>} />` |
| Calendario | Abajo |
| Repartir casos por un número | Abajo, en Puntos |
| Crear varias cosas desde una pantalla | `<CreateMenu label="Crear" options={[{ id: 'cita', label: 'Cita', detail: 'Con día y hora', icon: 'calendar', run: abrirCita }]} />`, de `vivo.jsx`: un solo «+», de dos a ocho opciones. Con una sola cosa, un `Button` |
| Algo que se abre encima | `<Sheet open={…} onClose={…} label="Nueva clase">…</Sheet>`, de `vivo.jsx`: hoja en el celular, ventana en el computador |
| Personas | `<Avatar who={{ name, photo, look }} />` y `<AvatarStack people={…} />`, de `vivo.jsx`. Sin foto, iniciales |
| Buscar o hacer, con ⌘K | `<CommandPalette open={…} onOpen={…} commands={[{ id, label, run }]} placeholder="…" />`, de `vivo.jsx` |
| Cifras | `<Stats><StatCard label="Citas de hoy" value={12} hint="3 sin confirmar" /></Stats>`. Sin `value` sale «—». No abras con cuatro cifras por costumbre: di primero qué hacer |
| Estado de una fila | `<Badge variant="success">Pagada</Badge>`: `neutral`, `brand`, `success`, `danger`, `info`. Siempre con texto |
| Bloque | `<Card title="Resumen">…</Card>`. Úsalo poco: el espacio separa mejor que las cajas |
| Aviso que se queda | `<Banner tone="info" title="Solo lectura">No puedes guardar en esta cuenta.</Banner>` |
| Cargando, error, vacío | `<Loading />`, `<ErrorState error={e} onRetry={leer} />`, `<EmptyState title="…" description="…" action={…} />`. `Load` ya usa los tres |
| Fechas | `formatDate(iso)`, `formatTime(iso)`, `dayOf(iso)` (`AAAA-MM-DD`), en la hora del aparato |

## Tabla

- `key` se busca en `data` y, si no está, en la fila: un registro de Meteor sirve tal cual. Se ordena tocando el encabezado, por el valor y no por lo que pinta `render`; para otro valor, `value: (r) => …` con un número, un texto o una fecha. `sortable: false` lo quita.
- En el celular se vuelve lista sola.
- Si quedan páginas, `onMore` pone «Cargar más» y apaga el orden: ordenar solo lo cargado engaña. Para ordenar así, `sort` y `onSort`, y pídele el orden a `records.query`.

## Calendario

```jsx
const [dia, setDia] = useState(dayOf(Date.now()));
const [mes, setMes] = useState({ from: '', to: '' });
const citas = useLoad(async () => (mes.from ? listar(mes) : { data: [] }), [mes]);

<Calendar day={dia} onDay={setDia} onMonth={setMes}
  events={(citas.data?.data ?? []).map((c) => ({ id: c.id, start: c.data.inicio, title: c.data.servicio, detail: c.data.sala, tone: 'success' }))}
  action={(e) => <Button size="sm" variant="secondary">Ver</Button>} />
{citas.error && <ErrorState error={citas.error} onRetry={citas.reload} />}
```

El mes y, al lado, lo del día elegido por hora. `onMonth` da `{ from, to }`, en ISO, al abrir y al cambiar de mes: es lo que recibe `listar`. No lo pongas dentro de `Load`: en un mes sin nada desaparecería.

## Puntos

```jsx
<Dots label="Cuánto esperó cada cita" items={citas} value={(c) => c.data.espera} steps={[5, 10, 15, 30]} format={(n) => `${n} min`}
  title={(c) => c.data.cliente} detail={(c) => formatDate(c.data.inicio)} />
```

Cada caso es un punto en la columna de su número, y al tocar una columna salen cuáles son. Úsalo cuando un promedio esconde lo importante: esperas, valores, días de atraso. `steps` son los cortes, de dos a cinco para que quepan en el celular. `label` lo oye quien usa lector de pantalla: el título a la vista lo pones tú. Cuenta solo los `items` que le des: si quedan páginas por traer, dilo.

## Lo tuyo

La pantalla que hace única a la plataforma (un plano de mesas, un horario por salón) la dibujas tú en `src/estilos.css`. Usa las variables y cambiará con la marca y el tema: `--fondo`, `--alto` (lo que flota), `--fila` (un fondo suave), `--tinta`, `--tinta2` (texto secundario), `--tinta3`, `--linea`, `--velo`, `--marca` con `--sobre-marca` encima, `--marca-texto` (la marca, como letra), `--marca-suave`, `--bien`, `--mal`, `--dato` (y sus `-suave`), `--radio` y `--letra`.

## Tu propio diseño

Pon `"sistema": "propio"`, borra `src/kit/`, quita `./marca/marca.css` de `main.jsx` y usa lo que quieras: tu CSS, Tailwind u otra librería, mientras el build deje archivos dentro del paquete. Lo que sigue siendo tuyo por cumplir: tema claro y oscuro (`theme` de `meteor.ready`), 375 px, contraste de 4,5, teclado, y nada de lo que el marco bloquea.

### Con una referencia

Sirve una captura, un archivo de diseño, un manual de marca o un sitio. Mírala y anota seis cosas: el color y dónde lo usa, la letra, qué tan junto va todo, qué tan redondas son las esquinas, qué se ve primero y cuánto aire hay entre bloques.

1. **Pasa a `marca.json`** el color, la letra y el logo de la empresa. Lo demás va en `src/estilos.css`: `:root { --radio: 4px; }` cambia las esquinas, y los tamaños y espacios se ajustan ahí.
2. **Decide.** Si la pantalla resuelve el trabajo de uno de los cuatro sistemas, úsalo con esa marca y esos ajustes. Si la referencia ordena la pantalla de otra manera, pon `propio` y sigue la referencia.
3. **Muéstrale una sola pantalla a la persona,** en celular y en computador, antes de hacer las demás.
4. **Toma la idea, no las cosas.** No copies el logo, las fotos, los textos ni las ilustraciones de otra empresa. Una letra, solo si es abierta o la persona tiene la licencia.

**Lo que no cambia, diga lo que diga la referencia:** 375 px, claro y oscuro, contraste de 4,5, nada cargado de otro dominio, no hacerse pasar por una pantalla de Meteor y nunca pedir contraseñas.

**Sin React:** `npm run marca` crea `src/marca/` desde `marca.json`. Copia a tu carpeta `src/kit/kit.css` y todo `src/marca/`, con su letra, cada vez que cambie la marca. Enlaza `marca.css` y después `kit.css`, pon el tema con `document.documentElement.dataset.tema = theme` y usa las clases: `m-btn m-btn-primary`, `m-form-group` con `m-form-label` y `m-input`, `m-card`, `m-badge m-badge-success`, `m-banner m-banner-info`, `m-empty`, `k-list`, `k-page`, `k-stats`.
