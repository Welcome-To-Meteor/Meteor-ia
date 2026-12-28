/**
 * De una línea del paquete a tu código: `npm run donde -- index-a1b2c3.js 1 4210`.
 * Los tres datos vienen en `detail` de met_app_list_failures. Usa los mapas que guardó el build en
 * `meteor/mapas/`: el nombre del archivo cambia con cada versión, así que no se confunde de build.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { SourceMap } from 'node:module';
import { fileURLToPath } from 'node:url';

const MAPAS = new URL('../meteor/mapas/', import.meta.url);

export function donde(archivo, linea, columna) {
  const ruta = new URL(`${archivo}.map`, MAPAS);
  if (!/^[\w.-]+$/.test(archivo) || !existsSync(ruta)) return null;
  const e = new SourceMap(JSON.parse(readFileSync(ruta, 'utf8'))).findEntry(linea - 1, Math.max(0, columna - 1));
  return e?.originalSource ? { archivo: e.originalSource.replace(/^(\.\.\/)+/, ''), linea: e.originalLine + 1 } : null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [archivo, linea, columna = '1'] = process.argv.slice(2);
  const r = archivo && linea ? donde(archivo, Number(linea), Number(columna)) : null;
  if (r) console.log(`${r.archivo}:${r.linea}`);
  else {
    const hay = existsSync(MAPAS) ? readdirSync(MAPAS).map((f) => f.replace(/\.map$/, '')).join(', ') : 'ninguno';
    console.error(`Uso: npm run donde -- <archivo> <línea> <columna>. Mapas guardados: ${hay || 'ninguno'}.`);
    process.exit(1);
  }
}
