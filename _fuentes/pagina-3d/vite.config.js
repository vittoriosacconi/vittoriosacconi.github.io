import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Una sección por archivo: <!-- @secao hero --> en el index.html se vuelve el contenido de src/sections/hero.html
const MARCA = /<!--\s*@secao\s+([\w-]+)\s*-->/g;
const inclui = (html) =>
  html.replace(MARCA, (_, nome) => inclui(readFileSync(resolve(import.meta.dirname, `src/sections/${nome}.html`), 'utf8')));
const secoes = () => ({
  name: 'secoes',
  transformIndexHtml: { order: 'pre', handler: inclui },
  handleHotUpdate({ file, server }) {
    if (file.includes('/src/sections/') && file.endsWith('.html')) server.ws.send({ type: 'full-reload' });
  },
});

export default defineConfig({
  plugins: [secoes()],
  // base relativa: el dist/ abre en cualquier carpeta del hosting, no solo en la raíz del dominio
  base: './',
  // Three.js solo ya pasa de 500 kB (minificado)
  build: { target: 'es2022', chunkSizeWarningLimit: 800 },
});
