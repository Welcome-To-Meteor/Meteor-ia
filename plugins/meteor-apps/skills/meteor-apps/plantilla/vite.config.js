import { mkdirSync, readdirSync, readFileSync, renameSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { kitParaElNavegador } from './herramientas/marco.mjs';
import { escribirMarca } from './herramientas/marca.mjs';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      // Los colores y la letra salen de marca.json. En `npm run dev` se rehacen al guardarlo.
      name: 'marca',
      buildStart() {
        this.addWatchFile(resolve('marca.json'));
        for (const aviso of escribirMarca()) this.warn(aviso);
      },
      configureServer(servidor) {
        servidor.watcher.add('marca.json').on('change', (f) => {
          if (!f.endsWith('marca.json')) return;
          try {
            for (const aviso of escribirMarca()) servidor.config.logger.warn(aviso);
          } catch (e) {
            servidor.config.logger.error(`marca.json: ${e.message}`); // a medio escribir: sigue con la marca anterior
          }
        });
      },
    },
    {
      // El título de la pestaña es el nombre de la app: sin esto, una copia sale con el de la plantilla.
      name: 'titulo',
      transformIndexHtml: (html) => {
        const nombre = String(JSON.parse(readFileSync('public/meteor.json', 'utf8')).name).replace(/&/g, '&amp;').replace(/</g, '&lt;');
        return html.replace(/<title>.*?<\/title>/s, () => `<title>${nombre}</title>`);
      },
    },
    {
      // Los mapas de código no viajan en el paquete, que es público: se quedan aquí para `npm run donde`.
      name: 'guardar-mapas',
      apply: 'build',
      closeBundle() {
        mkdirSync('meteor/mapas', { recursive: true });
        for (const f of readdirSync('dist', { recursive: true })) if (f.endsWith('.map')) renameSync(join('dist', f), join('meteor/mapas', basename(f)));
      },
    },
    {
      // Solo en `npm run dev`: el kit de prueba, en la misma dirección que el de verdad.
      name: 'kit-de-prueba',
      apply: 'serve',
      configureServer: (servidor) => {
        servidor.middlewares.use('/__meteor/kit/v1.js', (_req, res) => res.setHeader('Content-Type', 'text/javascript').end(kitParaElNavegador()));
      },
    },
  ],
  build: {
    sourcemap: 'hidden',
    // El host de apps no admite tipografías incrustadas en el CSS: todo va como archivo.
    assetsInlineLimit: 0,
    // El ayudante de precarga usa `fetch`, que el host bloquea.
    modulePreload: { polyfill: false },
  },
});
