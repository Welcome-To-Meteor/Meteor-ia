#!/usr/bin/env node
/**
 * Arma el zip de una app ya construida y lo sube a la dirección que entrega
 * `met_app_deploy`. No usa credenciales: la dirección, de un solo uso, es la
 * única autorización. No depende de nada fuera de Node.
 *
 *   node subir.mjs dist --resumen
 *       Imprime en JSON lo que piden met_app_validate (`files`) y met_app_deploy
 *       (`file_count`, `total_bytes`, `zip_sha256`). No sube nada.
 *
 *   node subir.mjs dist <upload.url> [zip_sha256]
 *       Arma el mismo zip y lo sube. Con `zip_sha256`, comprueba antes que la
 *       carpeta no cambió desde el resumen.
 *
 * El zip sale idéntico byte a byte mientras no cambien los archivos (orden fijo,
 * fecha fija, sin compresión): por eso la huella del resumen sirve al subir.
 */
import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MB = 1024 * 1024;
export const LIMITES = { zip: 50 * MB, archivo: 25 * MB, total: 200 * MB, archivos: 2000 };
const RUTA_DE_SUBIDA = /^\/api\/v1\/apps\/uploads\/[A-Za-z0-9_-]{43}$/;
const BASURA = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini', '__MACOSX']);

/** Un problema que la persona o el agente puede arreglar: se muestra sin traza. */
export class Problema extends Error {}

/** Los archivos de la carpeta, con su ruta relativa y en orden fijo. */
export function leerCarpeta(carpeta) {
  const archivos = [];
  const recorrer = (dir, base) => {
    let nombres;
    try {
      nombres = readdirSync(dir);
    } catch {
      throw new Problema(`No se puede leer la carpeta «${carpeta}». Construye la app antes (npm run build).`);
    }
    for (const nombre of nombres) {
      if (BASURA.has(nombre) || nombre.startsWith('._')) continue;
      const completa = join(dir, nombre);
      const path = base ? `${base}/${nombre}` : nombre;
      const info = lstatSync(completa);
      if (info.isSymbolicLink()) throw new Problema(`«${path}» es un enlace. Copia el archivo de verdad dentro de la carpeta.`);
      if (info.isDirectory()) recorrer(completa, path);
      else if (info.isFile()) {
        if (info.size > LIMITES.archivo) throw new Problema(`«${path}» pesa más de 25 MB. Redúcelo o quítalo.`);
        archivos.push({ path, datos: readFileSync(completa) });
      }
    }
  };
  recorrer(carpeta, '');
  archivos.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

  const rutas = new Set(archivos.map((a) => a.path));
  if (!rutas.has('meteor.json')) {
    throw new Problema(`Falta «meteor.json» en la raíz de «${carpeta}». Con la plantilla va en «public/meteor.json».`);
  }
  if (archivos.length > LIMITES.archivos) throw new Problema(`La app trae ${archivos.length} archivos; el máximo es ${LIMITES.archivos}.`);
  const total = archivos.reduce((n, a) => n + a.datos.length, 0);
  if (total > LIMITES.total) throw new Problema('La app pesa más de 200 MB.');
  return archivos;
}

const TABLA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(datos) {
  let c = 0xffffffff;
  for (const byte of datos) c = TABLA_CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Un zip sin compresión («store»), con fecha fija: 1-ene-1980. */
export function armarZip(archivos) {
  const partes = [];
  const directorio = [];
  let posicion = 0;
  for (const { path, datos } of archivos) {
    const nombre = Buffer.from(path, 'utf8');
    // Lo que comparten la cabecera local y la del directorio central.
    const comun = Buffer.alloc(26);
    comun.writeUInt16LE(20, 0); // versión necesaria
    comun.writeUInt16LE(0x0800, 2); // nombres en UTF-8
    comun.writeUInt16LE(0, 4); // sin compresión
    comun.writeUInt16LE(0, 6); // hora
    comun.writeUInt16LE(0x21, 8); // fecha
    comun.writeUInt32LE(crc32(datos), 10);
    comun.writeUInt32LE(datos.length, 14);
    comun.writeUInt32LE(datos.length, 18);
    comun.writeUInt16LE(nombre.length, 22);
    comun.writeUInt16LE(0, 24); // sin campos extra

    const local = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), comun, nombre]);
    const cola = Buffer.alloc(14); // comentario, disco y atributos: todo en cero
    cola.writeUInt32LE(posicion, 10);
    directorio.push(Buffer.from([0x50, 0x4b, 0x01, 0x02, 20, 0]), comun, cola, nombre);
    partes.push(local, datos);
    posicion += local.length + datos.length;
  }
  const central = Buffer.concat(directorio);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(archivos.length, 8);
  fin.writeUInt16LE(archivos.length, 10);
  fin.writeUInt32LE(central.length, 12);
  fin.writeUInt32LE(posicion, 16);
  return Buffer.concat([...partes, central, fin]);
}

/** El zip de la carpeta y lo que hay que declarar de él. */
export function prepararPaquete(carpeta) {
  const archivos = leerCarpeta(carpeta);
  const zip = armarZip(archivos);
  if (zip.length > LIMITES.zip) throw new Problema('El paquete pesa más de 50 MB. Reduce imágenes o videos.');
  return {
    zip,
    resumen: {
      file_count: archivos.length,
      total_bytes: archivos.reduce((n, a) => n + a.datos.length, 0),
      zip_sha256: createHash('sha256').update(zip).digest('hex'),
      files: archivos.map((a) => ({ path: a.path, bytes: a.datos.length })),
    },
  };
}

/** Solo la dirección de subida de Meteor: el paquete no se manda a ningún otro lado. */
export function revisarDireccion(texto) {
  let url;
  try {
    url = new URL(texto);
  } catch {
    throw new Problema('La dirección de subida no es válida. Usa tal cual el «upload.url» de met_app_deploy.');
  }
  const local = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
  const deMeteor = url.protocol === 'https:' && (url.hostname === 'meteor.com.co' || url.hostname.endsWith('.meteor.com.co'));
  if ((!local && !deMeteor) || !RUTA_DE_SUBIDA.test(url.pathname) || url.search || url.username || url.password) {
    throw new Problema('Esa no es una dirección de subida de Meteor. Usa tal cual el «upload.url» de met_app_deploy.');
  }
  return url;
}

const SIN_RECONSTRUIR =
  'Es un fallo pasajero: no reconstruyas la app. Mira met_app_status; si la versión no quedó lista, llama met_app_deploy con el mismo resumen y sube otra vez.';
const QUE_HACER = {
  upload_busy: 'Hay otras subidas en curso. Espera unos segundos y repite este mismo comando: la dirección todavía sirve.',
  apps_unavailable: SIN_RECONSTRUIR,
  deploy_upload_failed: 'Meteor no pudo guardar un archivo. Sin reconstruir, llama met_app_deploy con el mismo resumen y sube otra vez.',
  upload_not_found: 'La dirección ya se usó o no existe. Vuelve a llamar met_app_deploy y usa la nueva.',
  upload_expired: 'La dirección venció (dura diez minutos). Vuelve a llamar met_app_deploy y usa la nueva.',
  zip_hash_mismatch: 'La carpeta cambió desde el resumen. Repite --resumen, llama met_app_deploy y sube otra vez.',
  bundle_mismatch: 'El resumen no coincide con el paquete. Repite --resumen, llama met_app_deploy y sube otra vez.',
};

/** Sube el zip. Devuelve la respuesta de Meteor o lanza un `Problema` con qué hacer. */
export async function subir(url, zip, pedir = fetch) {
  let res;
  try {
    res = await pedir(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/zip' },
      body: zip,
      redirect: 'error',
    });
  } catch {
    // Sin el detalle: podría traer la dirección, que es de un solo uso.
    throw new Problema('No se pudo subir: falló la conexión. Mira met_app_status; si la versión no avanzó, llama met_app_deploy otra vez.');
  }
  const cuerpo = await res.json().catch(() => null);
  // La API envuelve la respuesta: { success, data }.
  if (res.ok) return cuerpo?.data ?? cuerpo;
  const error = cuerpo?.error ?? cuerpo ?? {};
  const lista = [...(error.errors ?? []), ...(error.details?.errors ?? [])].map(
    (e) => `  - ${e.param ?? e.path ?? ''}: ${e.message ?? e.reason ?? e.code}${e.hint ? ` ${e.hint}` : ''}`,
  );
  const pasajero = res.status >= 500 || !cuerpo;
  const consejo =
    QUE_HACER[error.code] ?? (pasajero ? SIN_RECONSTRUIR : 'Corrige lo que dice el error, construye de nuevo y repite desde --resumen.');
  const texto = [`Meteor no aceptó el paquete (${error.code ?? `HTTP ${res.status}`}): ${error.message ?? ''}`, ...lista, consejo].join('\n');
  // Un 404 genérico repite la ruta: la dirección de un solo uso no se imprime nunca.
  throw new Problema(texto.replaceAll(url.pathname.split('/').pop(), '…'));
}

async function principal([carpeta, destino, huella]) {
  if (!carpeta || !destino) {
    throw new Problema('Uso: node subir.mjs <carpeta> --resumen\n     node subir.mjs <carpeta> <upload.url> [zip_sha256]');
  }
  if (destino === '--resumen') {
    console.log(JSON.stringify(prepararPaquete(carpeta).resumen, null, 2));
    return;
  }
  const url = revisarDireccion(destino);
  const { zip, resumen } = prepararPaquete(carpeta);
  if (huella && huella !== resumen.zip_sha256) throw new Problema(QUE_HACER.zip_hash_mismatch);
  const r = await subir(url, zip);
  console.log(`Subida lista: versión ${r?.n ?? ''}, ${resumen.file_count} archivos, huella ${resumen.zip_sha256}.`);
  for (const aviso of r?.warnings ?? []) console.log(`Aviso ${aviso.code} en ${aviso.param}: ${aviso.message}`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  principal(process.argv.slice(2)).catch((e) => {
    console.error(e instanceof Problema ? e.message : `Error inesperado: ${e.message}`);
    process.exitCode = 1;
  });
}
