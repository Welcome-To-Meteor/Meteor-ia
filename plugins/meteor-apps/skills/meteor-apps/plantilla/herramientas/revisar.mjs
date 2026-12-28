/**
 * Lo que Meteor bloquea o rechaza, dicho antes de subir. Lee tu código (`src/`, `index.html`) y el
 * resultado (`dist/`). Cada problema dice dónde y cómo se arregla. No reemplaza a met_app_validate.
 */
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { leerMarca, problemasDeMarca } from './marca.mjs';

const EN_EL_CODIGO = [
  [/<form\b[^>]*\saction=["'`]|\sformaction=["'`]/i, 'manda un formulario a una dirección: el marco lo bloquea', 'Quita `action` y atiende `onSubmit` con `preventDefault()`.'],
  [/\b(localStorage|sessionStorage|indexedDB)\b|document\.cookie/, 'guarda en el navegador: ahí lanza un error', 'Guárdalo con `records.create`, o en memoria.'],
  [/\bfetch\s*\(|XMLHttpRequest|\bWebSocket\b|\bEventSource\b|sendBeacon/, 'llama a la red: el marco la bloquea', 'Los datos van por `meteor.datos.call`; otro sistema, por un flujo.'],
  [/\b(alert|confirm|prompt)\s*\(/, 'usa un aviso del navegador: no aparece', 'Dibuja el aviso en la página.'],
  [/target=["']_blank|window\.open\s*\(|location\.(href|assign|reload|replace)/, 'abre otra página o recarga: corta la conexión con Meteor', 'Una sola página, con rutas `#`.'],
  [/\bsetInterval\s*\(/, 'consulta por reloj', 'Consulta al abrir o cuando la persona lo pide.'],
  [/navigator\.(geolocation|mediaDevices)/, 'pide ubicación, cámara o micrófono: el marco los cierra', 'Para una foto, `meteor.files.pick`.'],
  [/\b(create)?BrowserRouter\b/, 'usa rutas sin `#`: en Safari la app se cae', 'Usa `HashRouter` o `createHashRouter`.'],
  [/\bnew (Shared)?Worker\s*\(/, 'arranca un ayudante (`Worker`): el marco no lo deja', 'Hazlo en la misma página, por partes.'],
  [/dangerouslySetInnerHTML|\.innerHTML\s*=/, 'mete HTML escrito por otros', 'Pinta el texto como texto.'],
];
const SECRETO = /\b(sk|rk|pk)_(live|test)_\w+|\bsk-[A-Za-z0-9_-]{20,}|\bAKIA[0-9A-Z]{16}\b|\bAIza[\w-]{35}|\bmet_(live|test)_\w+|BEGIN [A-Z ]*PRIVATE KEY/;
/** Las que se midieron y no funcionan dentro del marco: `referencia/librerias.md` de la skill. */
export const NO_SIRVEN = {
  html2canvas: 'Dibuja en un `<canvas>` tuyo.',
  'maplibre-gl': 'Usa `leaflet` con un plano propio como imagen.',
};
const DE_AFUERA = /(?:src|href)\s*=\s*["'](?:https?:)?\/\//i;

function archivosDe(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    const s = lstatSync(p);
    return s.isDirectory() ? archivosDe(p) : s.isFile() ? [p] : [];
  });
}

/** Devuelve `[{ donde, problema, arreglo }]`; vacío si está bien. */
export function revisar(raiz) {
  const salida = [];
  const anotar = (donde, problema, arreglo) => salida.push({ donde, problema, arreglo });
  const usadas = new Map();
  const flujosUsados = new Map();
  const accionesUsadas = new Map();
  const documentosUsados = new Map();

  // Una app sin construir no tiene `index.html` en la raíz: su código es lo que está en `dist/`.
  const construida = existsSync(join(raiz, 'index.html'));
  const fuentes = construida ? [...archivosDe(join(raiz, 'src')), join(raiz, 'index.html')] : archivosDe(join(raiz, 'dist'));
  for (const f of fuentes.filter((x) => existsSync(x) && /\.(jsx?|tsx?|html)$/.test(x) && !x.endsWith('.d.ts'))) {
    // Los comentarios no cuentan: suelen explicar justo lo que no se hace.
    readFileSync(f, 'utf8').split('\n').forEach((escrita, i) => {
      const linea = escrita.replace(/\/\*.*?\*\//g, '');
      if (/^\s*(\/\/|\*|\/\*)/.test(linea)) return;
      const donde = `${relative(raiz, f)}:${i + 1}`;
      for (const [re, problema, arreglo] of EN_EL_CODIGO) if (re.test(linea)) anotar(donde, problema, arreglo);
      if (SECRETO.test(linea)) anotar(donde, 'trae una llave: el paquete es público', 'Quítala y cámbiala en su sistema. Otro sistema se conecta por un flujo.');
      for (const m of linea.matchAll(/datos\.call\(\s*['"`]([\w.]+)['"`]/g)) usadas.set(m[1], donde);
      for (const m of linea.matchAll(/flows\.run\(\s*['"`]([\w-]+)['"`]/g)) flujosUsados.set(m[1], donde);
      for (const m of linea.matchAll(/actions\.run\(\s*['"`]([\w-]+)['"`]/g)) accionesUsadas.set(m[1], donde);
      for (const m of linea.matchAll(/files\.pdf\(\s*['"`]([\w-]+)['"`]/g)) documentosUsados.set(m[1], donde);
    });
  }

  if (existsSync(join(raiz, 'package.json'))) {
    const { dependencies = {} } = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8'));
    for (const [n, arreglo] of Object.entries(NO_SIRVEN)) if (dependencies[n]) anotar('package.json', `\`${n}\` no funciona dentro de Meteor`, arreglo);
  }

  const suManifiesto = construida ? 'public/meteor.json' : 'dist/meteor.json';
  const ruta = join(raiz, suManifiesto);
  let manifiesto = null;
  try {
    manifiesto = JSON.parse(readFileSync(ruta, 'utf8'));
  } catch (e) {
    anotar(suManifiesto, `no se puede leer: ${e.message}`, 'Corrige el JSON.');
  }
  if (manifiesto) {
    const pedidas = new Set((manifiesto.permissions ?? []).map((p) => p.operation));
    for (const [op, donde] of usadas) if (!pedidas.has(op)) anotar(donde, `usa «${op}» y no está en \`permissions\``, `Agrégala en ${suManifiesto}, con su motivo.`);
    if (usadas.size > 0) for (const op of pedidas) if (!usadas.has(op)) anotar(suManifiesto, `pide «${op}» y la app no la usa`, 'Quítala: la persona que aprueba lee cada permiso.');
    const declarados = new Set((manifiesto.flows ?? []).map((f) => f.name));
    for (const [n, donde] of flujosUsados) if (!declarados.has(n)) anotar(donde, `corre el flujo «${n}» y no está en \`flows\``, `Agrégalo en ${suManifiesto}.`);
    // Los de `on` los corre Meteor, no la app.
    for (const r of manifiesto.on ?? []) flujosUsados.set(r.run, suManifiesto);
    for (const n of declarados) if (!flujosUsados.has(n)) anotar(suManifiesto, `declara el flujo «${n}» y la app no lo corre`, 'Quítalo de `flows`.');
    const acciones = new Set((manifiesto.actions ?? []).map((a) => a.name));
    for (const [n, donde] of accionesUsadas) if (!acciones.has(n)) anotar(donde, `pide la acción «${n}» y no está en \`actions\``, `Agrégala en ${suManifiesto}.`);
    for (const n of acciones) if (!accionesUsadas.has(n)) anotar(suManifiesto, `declara la acción «${n}» y la app no la pide`, 'Quítala de `actions`: la persona que aprueba escoge con qué corre cada una.');
    const documentos = new Set((manifiesto.documents ?? []).map((d) => d.name));
    for (const [n, donde] of documentosUsados) if (!documentos.has(n)) anotar(donde, `arma el documento «${n}» y no está en \`documents\``, `Agrégalo en ${suManifiesto}.`);
    for (const n of documentos) if (!documentosUsados.has(n)) anotar(suManifiesto, `declara el documento «${n}» y la app no lo arma`, 'Quítalo de `documents`.');
    if (manifiesto.id === 'mi-app') anotar(suManifiesto, 'el `id` es el de la plantilla', 'Ponle el de tu app: queda fijo desde la primera versión.');
  }

  const dist = join(raiz, 'dist');
  if (existsSync(dist)) {
    const html = existsSync(join(dist, 'index.html')) ? readFileSync(join(dist, 'index.html'), 'utf8') : '';
    if (!html) anotar('dist/', 'falta index.html en la raíz', 'Corre `npm run build`.');
    else {
      const kit = html.indexOf('/__meteor/kit/v1.js');
      if (kit < 0) anotar('dist/index.html', 'no carga el kit', 'Agrega `<script src="/__meteor/kit/v1.js"></script>` antes de tu código.');
      else if (html.search(/<script[^>]*type="module"/) >= 0 && html.search(/<script[^>]*type="module"/) < kit) anotar('dist/index.html', 'carga tu código antes que el kit', 'Pon el kit primero.');
      if (/<script(?![^>]*\bsrc=)[^>]*>|\son[a-z]+=/i.test(html)) anotar('dist/index.html', 'trae un script o un `onclick` escrito en el HTML', 'Pásalo a un archivo .js.');
      if (DE_AFUERA.test(html)) anotar('dist/index.html', 'carga algo de otro dominio', 'Ponlo dentro del paquete.');
      if (/(?:src|href)="\/(?!__meteor\/kit\/v1\.js)/.test(html)) anotar('dist/index.html', 'usa una ruta que empieza por /', "Deja `base: './'` en vite.config.js.");
    }
    if (construida && !existsSync(join(dist, 'meteor.json'))) anotar('dist/', 'falta meteor.json', 'Va en public/ y Vite lo copia.');
    for (const f of archivosDe(dist).filter((x) => /\.(js|css|html)$/.test(x))) {
      if (SECRETO.test(readFileSync(f, 'utf8'))) anotar(relative(raiz, f), 'trae una llave: el paquete es público', 'Quítala y construye de nuevo.');
    }
    for (const f of archivosDe(dist)) if (extname(f) === '.map') anotar(relative(raiz, f), 'es un mapa de código', 'Quita `sourcemap` del build.');
  }
  // Una app sin construir puede no llevar marca.json.
  if (existsSync(join(raiz, 'marca.json'))) {
    try {
      for (const [problema, arreglo] of problemasDeMarca(leerMarca(raiz), raiz)) anotar('marca.json', problema, arreglo);
    } catch (e) {
      anotar('marca.json', `no se puede leer: ${e.message}`, 'Corrige el JSON.');
    }
  }
  return salida;
}
