/**
 * `npm run probar`: lo que hay que ver en verde antes de subir.
 *
 *  1. Tipos al día y sin errores (si está TypeScript).
 *  2. Tus pruebas (`pruebas/*.test.mjs`).
 *  3. El build, y lo que Meteor bloquea o rechaza (`revisar.mjs`).
 *  4. La app abierta en el marco, en ocho situaciones, con una foto de cada una en `meteor/fotos/`.
 *     Necesita Chrome o Edge; sin él, corre `npm run ver` y mírala tú.
 *
 * Sale con 1 si algo falla. Con `--rapido` se salta el paso 4.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirMarco, ESCENARIOS } from './marco.mjs';
import { escribirMarca } from './marca.mjs';
import { revisar } from './revisar.mjs';
import { rutaDelManifiesto } from './tipos.mjs';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));
const FOTOS = join(RAIZ, 'meteor/fotos');
let fallas = 0;
const bien = (t) => console.log(`✓ ${t}`);
const mal = (t, arreglo) => {
  fallas += 1;
  console.log(`✗ ${t}${arreglo ? `\n    → ${arreglo}` : ''}`);
};
const correr = (args, opciones = {}) => spawnSync(process.execPath, args, { cwd: RAIZ, encoding: 'utf8', ...opciones });
const salidaDe = (r) => `${r.stdout ?? ''}${r.stderr ?? ''}`.trim().split('\n').slice(-25).join('\n    ');

function navegador() {
  const { ProgramFiles: p = 'C:\\Program Files', 'ProgramFiles(x86)': p86 = 'C:\\Program Files (x86)' } = process.env;
  return [
    process.env.CHROME,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge',
    `${p}\\Google\\Chrome\\Application\\chrome.exe`, `${p86}\\Google\\Chrome\\Application\\chrome.exe`, `${p86}\\Microsoft\\Edge\\Application\\msedge.exe`,
  ].find((x) => x && existsSync(x));
}

/** Los problemas de una situación, como `[texto, arreglo]`. */
function problemasDe(nombre, i) {
  const salida = [];
  const anotar = (...x) => salida.push(x);
  if (!i?.pantalla) return [['la app no respondió', 'Mira la consola con `npm run ver`. Suele ser un error al cargar.']];
  const de = (x) => (x.file ? ` (${x.file}:${x.line})` : '');
  for (const e of i.errores.slice(0, 3)) anotar(`${e.message}${de(e)}`, 'Atrapa el error y muéstralo en la pantalla.');
  for (const b of i.bloqueados.slice(0, 3)) anotar(`el marco bloqueó ${b.que} ${b.uri}${de(b)}`, 'Va dentro del paquete, en un archivo .js o .css.');
  if (i.pantalla.formularios > 0) anotar('un <form> tiene `action`', 'El marco no deja que mande nada: quítalo y atiende `onSubmit` con `preventDefault()`.');
  if (!i.pantalla.texto) anotar(`la pantalla quedó en blanco`, 'Muestra cargando, sin datos y error.');
  else if (i.pantalla.cargando || /cargando|loading/i.test(i.pantalla.texto)) anotar(`se quedó cargando`, 'Cuando una consulta falla, pasa a error. Nada queda esperando.');
  if (i.pantalla.desborda) anotar(`se sale de lado a 375 px`, 'Revisa anchos fijos y tablas.');
  if (!i.pantalla.idioma) anotar(`el HTML no dice su idioma`, 'Pon `lang="es"` en <html>.');
  // Una consulta mal hecha es un error de la app; una falla que el escenario provoca, no.
  const deLaApp = new Set(['param_invalid', 'body_invalid', 'input_invalid', 'record_invalid', 'type_unknown', 'field_not_indexed', 'too_many_rows', 'operation_unknown', 'flow_not_declared', 'file_not_declared', 'no_operations_declared', ...(nombre === 'sin-permiso' ? [] : ['operation_not_granted'])]);
  for (const l of i.llamadas.filter((x) => !x.ok && deLaApp.has(x.code)).slice(0, 3)) anotar(`${l.operation} → ${l.code}${l.param ? ` en ${l.param}` : ''}`, l.hint);
  if (nombre === 'con-datos' && declara && i.llamadas.length === 0) anotar('la app no pidió nada al abrir', 'Llama a `meteor.datos.call` después de `meteor.ready`.');
  return salida;
}

async function enElMarco(chrome) {
  mkdirSync(FOTOS, { recursive: true });
  const informes = {};
  const { url, cerrar } = await abrirMarco({ alInformar: (n, i) => (informes[n] = i) });
  const nombres = Object.keys(ESCENARIOS);
  const abrir = (nombre) => {
    const perfil = mkdtempSync(join(tmpdir(), 'app-de-meteor-'));
    return new Promise((listo) => {
      const p = spawn(chrome, [
        '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions', '--hide-scrollbars', `--user-data-dir=${perfil}`,
        '--window-size=500,900', `--screenshot=${join(FOTOS, `${nombre}.png`)}`, `${url}/?solo&escenario=${nombre}`,
      ], { stdio: 'ignore' });
      const plazo = setTimeout(() => p.kill('SIGKILL'), 30_000);
      const fin = () => (clearTimeout(plazo), listo());
      p.on('close', fin).on('error', fin);
    }).finally(() => rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));
  };
  try {
    // De a tres: más ventanas a la vez dejan sin aire a un computador pequeño.
    const cola = [...nombres];
    await Promise.all([1, 2, 3].map(async () => {
      while (cola.length > 0) await abrir(cola.shift());
    }));
    // El mismo problema en varias situaciones se dice una vez.
    const vistos = new Map();
    for (const nombre of nombres) {
      const problemas = problemasDe(nombre, informes[nombre]);
      for (const [t, arreglo] of problemas) vistos.set(t, { arreglo, en: [...(vistos.get(t)?.en ?? []), ESCENARIOS[nombre]] });
      if (problemas.length === 0) bien(`${ESCENARIOS[nombre]} · «${informes[nombre].pantalla.texto.replace(/\s+/g, ' ').slice(0, 90)}»`);
    }
    for (const [t, { arreglo, en }] of vistos) mal(`${en.length === nombres.length ? 'Siempre' : en.join(', ')}: ${t}`, arreglo);
    console.log('  Fotos en meteor/fotos/. Míralas: el texto no dice si se ve bien.');
  } finally {
    await cerrar();
  }
}

let declara = false;
try {
  declara = (JSON.parse(readFileSync(join(RAIZ, rutaDelManifiesto()), 'utf8')).permissions ?? []).length > 0;
} catch { /* lo dice la revisión, con su arreglo */ }
const deNode = (r) => join(RAIZ, 'node_modules', r);
correr(['herramientas/datos.mjs']);
try {
  for (const a of escribirMarca()) console.log(`! ${a}`);
} catch { /* lo dice la revisión, con su arreglo */ }
const tipos = correr(['herramientas/tipos.mjs']);
if (tipos.status !== 0) mal('No se pudieron generar los tipos', salidaDe(tipos));
else if (existsSync(deNode('typescript/bin/tsc')) && existsSync(join(RAIZ, 'jsconfig.json'))) {
  const r = correr([deNode('typescript/bin/tsc'), '--noEmit', '-p', 'jsconfig.json']);
  if (r.status === 0) bien('Los tipos cuadran con meteor.json');
  else mal('Los tipos no cuadran', salidaDe(r));
}

const pruebas = existsSync(join(RAIZ, 'pruebas')) ? readdirSync(join(RAIZ, 'pruebas')).filter((f) => f.endsWith('.test.mjs')) : [];
if (pruebas.length > 0) {
  const r = correr(['--test', ...pruebas.map((f) => `pruebas/${f}`)], { env: { ...process.env, NODE_TEST_CONTEXT: undefined } });
  if (r.status === 0) bien(`Tus pruebas pasan (${pruebas.length} archivo${pruebas.length === 1 ? '' : 's'})`);
  else mal('Tus pruebas fallan', salidaDe(r));
}

if (existsSync(deNode('vite/bin/vite.js'))) {
  const r = correr([deNode('vite/bin/vite.js'), 'build', '--logLevel', 'warn']);
  if (r.status === 0) bien('El build termina');
  else mal('El build falla', salidaDe(r));
}
const problemas = revisar(RAIZ);
for (const p of problemas) mal(`${p.donde}: ${p.problema}`, p.arreglo);
if (problemas.length === 0) bien('Nada de lo que Meteor bloquea');

if (!process.argv.includes('--rapido') && existsSync(join(RAIZ, 'dist/index.html'))) {
  const chrome = navegador();
  if (chrome) await enElMarco(chrome);
  else console.log('– No encontré Chrome ni Edge: corre `npm run ver` y mira la app tú. Si está en otra carpeta, pon su ruta en la variable CHROME.');
}
console.log(fallas === 0 ? '\nTodo bien. Sigue: subir.' : `\n${fallas} por arreglar.`);
process.exit(fallas === 0 ? 0 : 1);
