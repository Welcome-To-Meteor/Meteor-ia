/**
 * De `marca.json` a la cara de la plataforma: escribe `src/marca/` (colores de los dos temas, letra, nombre y logo).
 *
 *   npm run marca                              con lo que dice marca.json; `npm run dev`, el build y `probar` ya lo hacen
 *   npm run marca -- --sistemas                los cuatro sistemas y qué trabajo resuelve cada uno
 *   npm run marca -- --desde meteor/adn.json   toma nombre, color y letra del ADN de marca de la cuenta
 *
 * Si un color de marca no se lee, corrige el tono, conserva el matiz y lo dice. Nunca cambia marca.json por eso.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = fileURLToPath(new URL('./', import.meta.url));
const RAIZ = fileURLToPath(new URL('../', import.meta.url));
const leer = (r) => JSON.parse(readFileSync(r, 'utf8'));
const DE_CADA_UNO = leer(join(AQUI, 'sistemas.json'));
export const SISTEMAS = Object.keys(DE_CADA_UNO);

/** Las letras del paquete. `sistema` no pesa nada: usa la del aparato. */
const DEL_APARATO = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
export const LETRAS = {
  'instrument-sans': ['Instrument Sans', '400 700'],
  geist: ['Geist', '300 700'],
  'host-grotesk': ['Host Grotesk', '300 800'],
  onest: ['Onest', '400 800'],
  hanken: ['Hanken Grotesk', '200 700'],
  sistema: null,
};

/* ---------- Color: se aclara u oscurece en OKLCH, que conserva el matiz ---------- */

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const hexDe = (c) => `#${c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
const lineal = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const curvo = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const luz = (hex) => rgb(hex).map(lineal).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
/** De 1 a 21. Un texto necesita 4,5. */
export const contraste = (a, b) => {
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
export const mezcla = (a, b, parte) => hexDe(rgb(a).map((v, i) => v * parte + rgb(b)[i] * (1 - parte)));

function aOklab(hex) {
  const [r, g, b] = rgb(hex).map(lineal);
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
function deOklab([L, a, b]) {
  const [l, m, s] = [L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.291485548 * b].map((v) => v ** 3);
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
/** El mismo color con otra claridad. Si no cabe en la pantalla, pierde saturación y no matiz. */
function conClaridad([, a, b], L) {
  for (let k = 1; k > 0; k -= 0.05) {
    const c = deOklab([L, a * k, b * k]);
    if (c.every((v) => v >= -0.001 && v <= 1.001)) return hexDe(c.map((v) => curvo(Math.max(0, v))));
  }
  return hexDe([L, L, L].map((v) => curvo(v ** 3)));
}
/** El tono más cercano al pedido que llega a `minimo` contra todos los fondos. */
export function legible(color, fondos, minimo = 4.5) {
  const alcanza = (c) => fondos.every((f) => contraste(c, f) >= minimo);
  if (alcanza(color)) return color;
  const lab = aOklab(color);
  const haciaNegro = fondos.reduce((s, f) => s + luz(f), 0) / fondos.length > 0.18;
  for (let n = 1; n <= 100; n += 1) {
    const L = haciaNegro ? lab[0] - n / 100 : lab[0] + n / 100;
    if (L < 0 || L > 1) break;
    const c = conClaridad(lab, L);
    if (alcanza(c)) return c;
  }
  return haciaNegro ? '#000000' : '#FFFFFF';
}

/* ---------- La marca ---------- */

const FORMATOS = { '.woff2': 'woff2', '.woff': 'woff' };
const sinPublic = (r) => r.replace(/^(\.?\/)?(public\/)?/, '');
const enPublic = (r) => `public/${sinPublic(r)}`;
const HEX = /^#[0-9a-f]{6}$/i;
const largo = (v) => (/^#[0-9a-f]{3}$/i.test(v ?? '') ? `#${[...v.slice(1)].map((c) => c + c).join('')}` : v);

/** Lo que está mal en marca.json, como `[problema, arreglo]`. */
export function problemasDeMarca(m, raiz) {
  const salida = [];
  const falta = (r) => raiz && !existsSync(join(raiz, r));
  const uno = (campo, valores) => m[campo] && !valores.includes(m[campo]) && salida.push([`\`${campo}\` no puede ser «${m[campo]}»`, `Pon uno de: ${valores.join(', ')}.`]);
  if (!m.sistema) salida.push(['falta escoger el sistema de diseño', 'Mira `npm run marca -- --sistemas`, escoge por el trabajo que resuelve la pantalla y ponlo en `sistema`. Si traes tu propio diseño, pon `propio`.']);
  uno('sistema', [...SISTEMAS, 'propio']);
  if (!m.nombre || m.nombre === 'Mi plataforma') salida.push(['falta el nombre de la plataforma', 'Ponlo en `nombre`: sale en el menú.']);
  if (typeof m.letra !== 'object' || !m.letra) uno('letra', Object.keys(LETRAS));
  else if (!m.letra.nombre || !FORMATOS[extname(m.letra.archivo ?? '')]) salida.push(['la letra propia está incompleta', 'Escribe `{ "nombre": "Mi Letra", "archivo": "letras/mi-letra.woff2" }`, en .woff2 o .woff.']);
  else if (falta(m.letra.archivo)) salida.push([`no existe ${m.letra.archivo}`, 'La ruta va desde la carpeta del proyecto.']);
  for (const c of ['logo', 'logo_oscuro']) if (m[c] && falta(enPublic(m[c]))) salida.push([`no existe ${enPublic(m[c])}`, `Pon el archivo de \`${c}\` en \`public/\`.`]);
  if (m.color && !HEX.test(largo(m.color))) salida.push([`\`color\` no es un color: «${m.color}»`, 'Escríbelo así: `#1F6F8B`.']);
  return salida;
}

const DE_ESTADO = { claro: { bien: '#0B7A55', mal: '#C11D2E', dato: '#2450C8' }, oscuro: { bien: '#4FD1A0', mal: '#FF7A85', dato: '#8FB0FF' } };

/** Los colores de un tema. `avisos` recibe lo que hubo que mover. */
function colores(n, tema, color, esPropio, avisos) {
  const planos = [n.fondo, n.alto, n.fila];
  const v = {
    '--fondo': n.fondo, '--alto': n.alto, '--fila': n.fila,
    '--tinta': n.tinta, '--tinta2': legible(n.tinta2, planos), '--tinta3': legible(n.tinta3, planos),
    '--linea': `color-mix(in srgb, ${n.tinta} 9%, transparent)`, '--velo': `color-mix(in srgb, ${n.tinta} 6%, transparent)`,
    '--sombra': tema === 'claro' ? '0 24px 60px -14px rgb(10 8 20 / .32)' : '0 24px 60px -14px rgb(0 0 0 / .7)',
  };
  for (const [s, c] of Object.entries(DE_ESTADO[tema])) {
    v[`--${s}-suave`] = mezcla(c, n.alto, tema === 'claro' ? 0.1 : 0.18);
    v[`--${s}`] = legible(c, [...planos, v[`--${s}-suave`]]);
  }
  // Un bloque del color de marca tiene que verse sobre la página; el texto que lleva encima, leerse.
  const visible = legible(color, [n.fondo, n.alto], tema === 'claro' ? 1.2 : 1.8);
  const encima = ['#FFFFFF', '#0B0B0C'].sort((a, b) => contraste(b, visible) - contraste(a, visible))[0];
  // De día, blanco si le falta poco: el color se oscurece un punto y se ve mejor que con letra negra.
  const sobre = tema === 'claro' && contraste('#FFFFFF', visible) >= 3 ? '#FFFFFF' : encima;
  const lleno = legible(visible, [sobre]);
  const suave = mezcla(lleno, n.fondo, tema === 'claro' ? 0.1 : 0.18);
  const letra = legible(color, [...planos, suave]);
  if (esPropio) {
    if (lleno !== color) avisos.push(`En ${tema}, ${color} no sirve de fondo para un botón: usan ${lleno}.`);
    if (letra !== color) avisos.push(`En ${tema}, ${color} no se lee como texto (${contraste(color, n.fondo).toFixed(1).replace('.', ',')} de 4,5): los textos de marca usan ${letra}.`);
  }
  return { ...v, '--marca': lleno, '--sobre-marca': sobre, '--marca-suave': suave, '--marca-texto': letra };
}

/**
 * @param {{ nombre?: string, sistema?: string, color?: string, letra?: string | { nombre: string, archivo: string }, logo?: string, logo_oscuro?: string }} m
 * @returns {{ css: string, js: string, copiar: string[][], avisos: string[], variables: Record<string, Record<string, string>> }}
 */
export function armarMarca(m) {
  const avisos = [];
  const s = DE_CADA_UNO[m.sistema] ?? DE_CADA_UNO.foco; // solo para poder verla antes de escoger
  const suyo = largo(m.color);
  const esPropio = HEX.test(suyo ?? '') && suyo.toUpperCase() !== s.color;
  const color = esPropio ? suyo.toUpperCase() : s.color;
  const propia = typeof m.letra === 'object' && m.letra?.nombre && FORMATOS[extname(m.letra.archivo ?? '')] ? m.letra : null;
  const clave = Object.hasOwn(LETRAS, typeof m.letra === 'string' ? m.letra : '') ? m.letra : s.letra;
  const [familia, pesos] = propia ? [propia.nombre, '100 900'] : (LETRAS[clave] ?? []);
  const copiar = propia ? [[propia.archivo, basename(propia.archivo)]] : familia ? [[join(AQUI, 'letras', `${clave}.woff2`), `${clave}.woff2`]] : [];
  const fijas = {
    '--letra': `${familia ? `'${familia}', ` : ''}${DEL_APARATO}`, '--titulo': String(s.titulo), '--radio': `${s.radio}px`,
  };
  const variables = {
    claro: colores(s.claro, 'claro', color, esPropio, avisos),
    oscuro: colores(s.oscuro, 'oscuro', esPropio ? color : s.oscuro.marca, esPropio, avisos),
  };
  const bloque = (o) => Object.entries(o).map(([k, v]) => `  ${k}: ${v};`).join('\n');
  const letras = copiar.map(([, a]) => `@font-face { font-family: '${familia}'; font-weight: ${pesos}; font-display: swap; src: url(./${a}) format('${FORMATOS[extname(a)]}'); }\n`).join('');
  const css = `/* Lo escribe \`npm run marca\` desde marca.json. No lo cambies: cambia marca.json. */
${letras}:root {
${bloque(fijas)}
${bloque(variables.claro)}
  color-scheme: light;
}
:root[data-tema='dark'] {
${bloque(variables.oscuro)}
  color-scheme: dark;
}
`;
  const js = `// Lo escribe \`npm run marca\` desde marca.json.\nexport const marca = ${JSON.stringify({ nombre: m.nombre || 'Mi plataforma', logo: m.logo ? `./${sinPublic(m.logo)}` : null, logoOscuro: m.logo_oscuro ? `./${sinPublic(m.logo_oscuro)}` : null }, null, 2)};\n`;
  return { css, js, copiar, avisos: m.sistema === 'propio' ? [] : avisos, variables };
}

export const leerMarca = (raiz = RAIZ) => (existsSync(join(raiz, 'marca.json')) ? leer(join(raiz, 'marca.json')) : {});

export function escribirMarca(raiz = RAIZ) {
  const { css, js, copiar, avisos } = armarMarca(leerMarca(raiz));
  const destino = join(raiz, 'src/marca');
  mkdirSync(destino, { recursive: true });
  const quedan = new Set(copiar.map(([, a]) => a));
  for (const f of readdirSync(destino)) if (extname(f) === '.woff2' && !quedan.has(f)) rmSync(join(destino, f));
  for (const [de, a] of copiar) copyFileSync(de.startsWith('/') || /^[A-Z]:/i.test(de) ? de : join(raiz, de), join(destino, a));
  // Solo si cambió: escribir siempre haría recargar `npm run dev` sin parar.
  for (const [f, texto] of [['marca.css', css], ['marca.js', js]]) if (!existsSync(join(destino, f)) || readFileSync(join(destino, f), 'utf8') !== texto) writeFileSync(join(destino, f), texto);
  return avisos;
}

/** Del ADN de marca de Meteor (Empresa › ADN de marca), lo que sirve aquí. Los colores vienen como texto libre. */
export function desdeAdn(adn) {
  const v = adn.visual ?? {};
  const tonos = (v.palette ?? []).flatMap((t) => String(t).match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) ?? []).map(largo);
  // El primero que sea un color de verdad: una paleta suele empezar por blanco, negro o gris.
  const color = tonos.find((t) => Math.hypot(...aOklab(t).slice(1)) > 0.04) ?? tonos[0];
  const pedidas = (v.typography ?? []).map((t) => String(t).toLowerCase().replace(/[^a-z]+/g, ' '));
  const letra = Object.keys(LETRAS).find((l) => l !== 'sistema' && pedidas.some((p) => p.includes(l.replace('-', ' '))));
  return { ...(adn.brand_name ? { nombre: adn.brand_name } : {}), ...(color ? { color: color.toUpperCase() } : {}), ...(letra ? { letra } : {}) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--sistemas')) {
    for (const [n, s] of Object.entries(DE_CADA_UNO)) console.log(`${n.padEnd(9)} ${s.para}`);
    process.exit(0);
  }
  const i = process.argv.indexOf('--desde');
  if (i > 0) {
    const tomado = desdeAdn(leer(join(RAIZ, process.argv[i + 1])));
    writeFileSync(join(RAIZ, 'marca.json'), `${JSON.stringify({ ...leerMarca(), ...tomado }, null, 2)}\n`);
    console.log(`Del ADN de marca: ${Object.entries(tomado).map(([k, v]) => `${k} ${v}`).join(', ') || 'nada que sirva'}. Muéstraselo a la persona.`);
  }
  const problemas = problemasDeMarca(leerMarca());
  for (const [p, a] of problemas) console.log(`✗ marca.json: ${p}\n    → ${a}`);
  for (const a of escribirMarca()) console.log(`! ${a}`);
  console.log('src/marca/ quedó al día.');
}
