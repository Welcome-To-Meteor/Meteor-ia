/**
 * El marco de Meteor en tu computador: sirve `dist/` dentro de un iframe con las mismas reglas que en
 * Meteor (sin que un formulario mande nada, sin red, sin guardar en el navegador, sin nada en línea) y con el kit de
 * prueba. Lo usan `npm run probar` y `npm run ver`. Escucha solo en 127.0.0.1.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../', import.meta.url));
export const DIST = resolve(RAIZ, 'dist');
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp4': 'video/mp4',
};
const POLITICA =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'none'; " +
  "form-action 'none'; base-uri 'none'; object-src 'none'; frame-src 'none'; sandbox allow-scripts allow-forms";

export const ESCENARIOS = {
  'con-datos': 'Con datos',
  vacia: 'Cuenta nueva, sin datos',
  muchos: 'Más de 100 registros',
  oscuro: 'Tema oscuro',
  'sin-permiso': 'La persona no puede guardar',
  falla: 'No responde al leer',
  'flujo-lento': 'El flujo tarda',
  'sin-ia': 'Sin inteligencia artificial por hoy',
  'sin-conexion': 'Abierta fuera de Meteor',
};
/** Solo si la app tiene algo para clientes: abierta por uno de ellos. */
export const ESCENARIO_DE_CLIENTE = ['cliente', 'La abrió uno de tus clientes'];

const leerJson = (r) => (existsSync(resolve(RAIZ, r)) ? JSON.parse(readFileSync(resolve(RAIZ, r), 'utf8')) : undefined);
if (Object.values((leerJson('dist/meteor.json') ?? leerJson('public/meteor.json'))?.data?.types ?? {}).some((t) => t.access === 'customer')) ESCENARIOS[ESCENARIO_DE_CLIENTE[0]] = ESCENARIO_DE_CLIENTE[1];

/** El kit como guion clásico, igual que el de verdad, y además cuenta lo que pasó en la app. */
export function kitParaElNavegador() {
  const fuente = readFileSync(new URL('./kit-de-prueba.js', import.meta.url), 'utf8').replaceAll(/^export /gm, '');
  const config = { manifiesto: leerJson('dist/meteor.json') ?? leerJson('public/meteor.json'), datos: leerJson('meteor/datos-de-ejemplo.json') ?? {} };
  return `(() => {
${fuente}
const escenario = new URLSearchParams(location.search).get('escenario') || 'con-datos';
const decir = (m) => parent !== window && parent.postMessage({ deLaApp: true, ...m }, '*');
const { meteor } = crearKit({ ...${JSON.stringify(config).replaceAll('<', '\\u003c')}, escenario, tema: escenario === 'oscuro' ? 'dark' : 'light', alLlamar: (l) => decir({ llamada: l }) });
Object.defineProperty(window, 'meteor', { value: meteor });
addEventListener('error', (e) => decir({ error: { message: e.message, file: (e.filename || '').split('/').pop(), line: e.lineno } }));
addEventListener('unhandledrejection', (e) => decir({ error: { message: 'Promesa sin atrapar: ' + (e.reason && (e.reason.code || e.reason.message) || e.reason) } }));
addEventListener('securitypolicyviolation', (e) => decir({ bloqueado: { que: e.effectiveDirective, uri: e.blockedURI, file: (e.sourceFile || '').split('/').pop(), line: e.lineNumber } }));
addEventListener('message', (e) => {
  if (e.source !== parent || !e.data || !e.data.contar) return;
  decir({ pantalla: { texto: document.body.innerText.trim().slice(0, 1500), formularios: document.querySelectorAll('form[action]:not([action^="javascript:"])').length, desborda: document.documentElement.scrollWidth > innerWidth + 1, idioma: document.documentElement.lang, cargando: document.querySelector('[aria-busy="true"]') !== null } });
});
})();`;
}

const pagina = (escenario) => `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Prueba</title>
<style>body{margin:0;font:14px system-ui}nav{padding:8px;border-bottom:1px solid #ccc;line-height:2}nav a{margin-right:12px}iframe{border:0;width:100%;height:calc(100vh - 80px)}.solo nav{display:none}.solo iframe{width:375px;height:100vh}</style>
<body${escenario.solo ? ' class="solo"' : ''}><nav>${Object.entries(ESCENARIOS).map(([k, v]) => `<a href="/?escenario=${k}">${k === escenario.nombre ? `<b>${v}</b>` : v}</a>`).join('')}</nav>
${escenario.solo ? `<img src="/__espera?escenario=${escenario.nombre}" alt="" hidden>` : ''}<iframe sandbox="allow-scripts allow-forms" src="/app/index.html?escenario=${escenario.nombre}"></iframe>
<script>
const informe = { llamadas: [], errores: [], bloqueados: [], pantalla: null };
const marco = document.querySelector('iframe');
addEventListener('message', (e) => {
  if (e.source !== marco.contentWindow || !e.data || !e.data.deLaApp) return;
  if (e.data.llamada) informe.llamadas.push(e.data.llamada);
  if (e.data.error) informe.errores.push(e.data.error);
  if (e.data.bloqueado) informe.bloqueados.push(e.data.bloqueado);
  if (e.data.pantalla) { informe.pantalla = e.data.pantalla; fetch('/__informe?escenario=${escenario.nombre}', { method: 'POST', body: JSON.stringify(informe) }); }
});
if (${escenario.solo}) marco.addEventListener('load', () => setTimeout(() => {
  marco.contentWindow.postMessage({ contar: true }, '*');
  setTimeout(() => informe.pantalla || fetch('/__informe?escenario=${escenario.nombre}', { method: 'POST', body: JSON.stringify(informe) }), 500);
}, 1200));
</script></body></html>`;

/** @param {(escenario: string, informe: object) => void} alInformar lo que contó la app en cada escenario. */
export function abrirMarco({ puerto = 0, alInformar = () => {} } = {}) {
  // La página no termina de cargar hasta que la app contó cómo quedó: así la foto sale con la app lista.
  const esperan = new Map();
  const soltar = (nombre) => {
    esperan.get(nombre)?.writeHead(204).end();
    esperan.delete(nombre);
  };
  const servidor = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const responder = (estado, tipo, cuerpo, mas = {}) => res.writeHead(estado, { 'Content-Type': tipo, 'Cache-Control': 'no-store', ...mas }).end(cuerpo);
    const nombre = Object.hasOwn(ESCENARIOS, url.searchParams.get('escenario') ?? '') ? url.searchParams.get('escenario') : 'con-datos';
    if (!/^(127\.0\.0\.1|localhost):\d+$/.test(req.headers.host ?? '')) return void responder(403, 'text/plain', 'Solo desde este computador.');
    if (url.pathname === '/__informe' && req.method === 'POST') {
      let cuerpo = '';
      req.on('data', (d) => (cuerpo += cuerpo.length < 200_000 ? d : ''));
      req.on('end', () => {
        try {
          alInformar(nombre, JSON.parse(cuerpo));
        } catch { /* un informe cortado cuenta como que no llegó */ }
        responder(204, 'text/plain', '');
        soltar(nombre);
      });
      return;
    }
    if (url.pathname === '/__espera') return void esperan.set(nombre, res);
    if (url.pathname === '/') return void responder(200, TIPOS['.html'], pagina({ nombre, solo: url.searchParams.has('solo') }));
    const comun = { 'Content-Security-Policy': POLITICA, 'Access-Control-Allow-Origin': '*', 'X-Content-Type-Options': 'nosniff' };
    if (url.pathname === '/__meteor/kit/v1.js') return void responder(200, TIPOS['.js'], kitParaElNavegador(), comun);
    const archivo = resolve(DIST, `.${decodeURIComponent(url.pathname).replace(/^\/app/, '')}`);
    if (!url.pathname.startsWith('/app/') || !archivo.startsWith(DIST + sep) || !existsSync(archivo) || !statSync(archivo).isFile()) return void responder(404, 'text/plain', 'No existe');
    responder(200, TIPOS[extname(archivo)] ?? 'application/octet-stream', readFileSync(archivo), comun);
  });
  return new Promise((listo) => servidor.listen(puerto, '127.0.0.1', () => listo({ url: `http://127.0.0.1:${servidor.address().port}`, cerrar: () => new Promise((r) => (servidor.closeAllConnections(), servidor.close(r))) })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!existsSync(DIST)) {
    console.error('Falta dist/: corre `npm run build`.');
    process.exit(1);
  }
  const { url } = await abrirMarco({ puerto: 0 });
  console.log(`Abre ${url} · Ctrl + C para cerrar`);
}
