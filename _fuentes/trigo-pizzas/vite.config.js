import { defineConfig } from 'vite';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { MASCOTE } from './src/marca/mascote.js';
import { bordaComoMascara } from './src/marca/borda.js';
import { paineis, faixa, menuDoCardapio, pilhaDoMural, corDoPrimeiroPainel } from './src/marca/paineis.js';
import { CARDAPIO, MARCA, MURAL } from './src/config.js';

// Una sección por archivo: <!-- @secao hero --> en el index.html se vuelve el contenido de src/sections/hero.html.
const SECAO = /<!--\s*@secao\s+([\w-]+)\s*-->/g;
const inclui = (html) =>
  html.replace(SECAO, (_, nome) => inclui(readFileSync(resolve(import.meta.dirname, `src/sections/${nome}.html`), 'utf8')));

// La mascota entra una sola vez, como símbolos de SVG: <!-- @marca --> se vuelve ese bloque y cada lugar usa
// <svg viewBox="%caixa:em-pe%"><use href="#capi-em-pe"/></svg>. El color viene del texto (currentColor).
const simbolos = () => `<svg class="so-leitor" aria-hidden="true" focusable="false" width="0" height="0"><defs>${Object.entries(MASCOTE)
  .map(([pose, { caixa, d }]) => `<symbol id="capi-${pose}" viewBox="${caixa.join(' ')}"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></symbol>`)
  .join('')}</defs></svg>`;

// El borde de papel rasgado es una sola máscara para toda la página (src/marca/borda.js). Junto va el color del primer
// panel del menú, que usan la franja de palabras y el fondo del menú.
const estiloDaBorda = () => `<style>:root{--borda:${bordaComoMascara({ semente: 11 })};--primeiro-painel:${corDoPrimeiroPainel()}}</style>`;

// Los datos de la marca en los HTML: %marca:cidade% se vuelve MARCA.cidade (src/config.js).
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Revisa, en cada armado, que toda imagen que cita el config.js exista en public/img/. Un nombre equivocado no rompe el
// build: solo se nota en el sitio cuando se elige el ítem (la escena no cambia). Por eso el aviso sale aquí, en la terminal.
let avisado = '';
function confereImagens() {
  const faltam = [];
  const existe = (caminho) => existsSync(resolve(import.meta.dirname, 'public/img', caminho));
  for (const categoria of CARDAPIO) for (const item of categoria.itens) {
    if (!existe(`produtos/${item.id}.webp`)) faltam.push(`produtos/${item.id}.webp (el plato de "${item.nome}")`);
    if (!existe(`produtos/${item.id}-p.webp`)) faltam.push(`produtos/${item.id}-p.webp (la miniatura de "${item.nome}")`);
    for (const nome of item.pecas) if (!existe(`pecas/${nome}.webp`)) faltam.push(`pecas/${nome}.webp (pieza de "${item.nome}")`);
    if (item.pecas.length !== 7) faltam.push(`"${item.nome}" tiene ${item.pecas.length} piezas: la escena usa 7`);
  }
  for (const n of MURAL) if (!existe(`mural/${n}.webp`)) faltam.push(`mural/${n}.webp (tarjeta del mural)`);
  const texto = [...new Set(faltam)].join('\n  - ');
  if (texto && texto !== avisado) console.warn(`\n[menú] el src/config.js cita imágenes que no están en public/img/:\n  - ${texto}\n`);
  avisado = texto;
}

const monta = (html) => (confereImagens(), inclui(html))
  .replace(/<!--\s*@marca\s*-->/g, simbolos)
  .replace(/<!--\s*@borda\s*-->/g, estiloDaBorda)
  .replace(/<!--\s*@paineis\s*-->/g, paineis)
  .replace(/<!--\s*@faixa\s*-->/g, faixa)
  .replace(/<!--\s*@menu-cardapio\s+([\w-]+)\s*-->/g, (_, classe) => menuDoCardapio(classe))
  .replace(/<!--\s*@mural-pilha\s*-->/g, pilhaDoMural)
  .replace(/%marca:([\w-]+)%/g, (_, campo) => esc(MARCA[campo] ?? ''))
  .replace(/%caixa:([\w-]+)%/g, (_, pose) => (MASCOTE[pose]?.caixa ?? [0, 0, 100, 100]).join(' '));

const secoes = () => ({
  name: 'secoes',
  transformIndexHtml: { order: 'pre', handler: monta },
  handleHotUpdate({ file, server }) {
    if ((file.includes('/src/sections/') && file.endsWith('.html')) || file.includes('/src/marca/') || file.endsWith('/src/config.js')) {
      server.ws.send({ type: 'full-reload' });
    }
  },
});

export default defineConfig({
  plugins: [secoes()],
  // base relativa: el dist/ abre en cualquier carpeta del hosting, no solo en la raíz del dominio
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
