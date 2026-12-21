// Conecta todo: el escenario 3D, el scroll del descenso, la etiqueta del hover, el case y los paneles.
import { criaPalco } from './gl/palco.js';
import { criaRolagem } from './motion/rolagem.js';
import { criaEtiqueta } from './motion/etiqueta.js';
import { criaCase } from './motion/case.js';
import { criaPaineis } from './motion/paineis.js';
import { criaBarra } from './motion/barra-rolagem.js';
import { AJUSTE } from './gl/camera.js';

window.__magmaViva = true; // el JS cargó: el seguro del index.html no necesita soltar la página
const html = document.documentElement;
const toque = matchMedia('(hover: none) and (pointer: coarse)').matches;
const leve = toque || innerWidth <= 760;   // texturas, modelo y antialiasing del celular
const reduzido = html.classList.contains('reduzido');

// la página siempre abre en lo alto del pozo
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

const canvas = document.querySelector('.palco');
const hero = document.querySelector('.hero');
const atras = ['.pular', '.barra', '.trilho', '.pe', '.pagina'].map(s => document.querySelector(s));
const trilho = document.querySelector('.trilho');
const pagina = document.querySelector('.pagina');

const palco = criaPalco(canvas, { celular: leve, reduzido });
const rolagem = criaRolagem({ celular: toque, trilho });
const etiqueta = criaEtiqueta();

// barras de scroll propias: la de la página y las de las cajas que se desplazan encima de la escena
criaBarra({ lenis: rolagem.lenis });
criaBarra({ caixa: document.querySelector('.case-rolagem'), dentro: document.querySelector('.case') });
for (const p of document.querySelectorAll('.painel')) criaBarra({ caixa: p, dentro: p });

let voltaParaObras = null; // el case abierto desde la lista vuelve a ella al cerrar

const paineis = criaPaineis({
  aoMudar: sincroniza,
  aoEscolherObra(i, botao) {
    voltaParaObras = i;
    caso.abre(i, { el: botao.querySelector('.obra-img'), sobre: true });
  },
});

const caso = criaCase({
  palco, celular: leve, reduzido,
  aoAbrir: sincroniza,
  // con el case entero en la pantalla, la lista que quedó debajo desaparece (vuelve cuando él cierre)
  aoAberto: () => { if (paineis.aberto) paineis.fecha({ instantaneo: true, devolveFoco: false }); },
  aoSair: () => {
    if (voltaParaObras !== null) paineis.mostra('obras', { instantaneo: true, foco: paineis.obra(voltaParaObras) });
  },
  aoFechar: () => { voltaParaObras = null; sincroniza(); },
});

// con una ventana abierta, la página de atrás no se desplaza ni recibe foco
function sincroniza() {
  const preso = caso.aberto || !!paineis.aberto;
  html.classList.toggle('trava', preso);
  for (const el of atras) if (el) el.inert = preso;
  if (preso) rolagem.para();
  else rolagem.volta();
}

// atajos de scroll: inicio, sala y las secciones de la página de abajo (desde el menú)
document.addEventListener('click', e => {
  const b = e.target.closest('[data-vai], [data-ir]');
  if (!b) return;
  e.preventDefault();
  if (paineis.aberto) paineis.fecha({ devolveFoco: false });
  const alvo = b.dataset.ir ? document.getElementById(b.dataset.ir) : null;
  rolagem.vai(alvo || b.dataset.vai);
});

// la página de abajo: cada bloque aparece al entrar en la pantalla, como antes
const io = new IntersectionObserver(es => es.forEach(en => {
  if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
}), { threshold: 0.12 });
document.querySelectorAll('.pagina .rv').forEach(el => io.observe(el));

// mouse: paralaje de la sala y tarjeta bajo el cursor (solo cuando está sobre la escena, no sobre un botón)
window.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  const n = palco.ndc(e.clientX, e.clientY);
  palco.estado.mouse.set(n.x, n.y);
  palco.estado.aponta = e.target === canvas;
}, { passive: true });
const someMouse = () => palco.estado.mouse.set(9, 9);
html.addEventListener('mouseleave', someMouse);
window.addEventListener('blur', someMouse);

// clic (o toque) en una tarjeta abre el case
canvas.addEventListener('click', e => {
  if (caso.aberto || paineis.aberto || palco.estado.luz < 0.5) return;
  const n = palco.ndc(e.clientX, e.clientY);
  const card = palco.cardEm(n.x, n.y);
  if (card) caso.abre(card.userData.indice, { card, ponto: { x: e.clientX, y: e.clientY } });
});

// apertura: la escena nace en el grafito y la brasa se enciende cuando llegaron las portadas y Caio (como mínimo medio
// segundo después de la primera pintura, para que se vea el cambio; como máximo 7 s, con lo que haya llegado)
const DUR_LUZ = reduzido ? 300 : 1800;
let luzT0 = -1;
const chegou = Promise.all([...palco.poco.promessas, palco.caio.promessa]);
const meioSegundo = new Promise(r => setTimeout(r, 500));
Promise.race([Promise.all([chegou, meioSegundo]), new Promise(r => setTimeout(r, 7000))]).then(() => {
  luzT0 = performance.now();
  html.classList.add('luz-acesa');
  // la barra del navegador acompaña el oscuro alrededor del anillo encendido
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(html).getPropertyValue('--barra-acesa').trim());
});
const acende = t => -(Math.cos(Math.PI * t) - 1) / 2;

let antes = performance.now();
function laco(agora) {
  const dt = Math.min(0.05, Math.max(0, (agora - antes) / 1000));
  antes = agora;
  const p = rolagem.passo(dt, agora);
  const e = palco.estado;
  e.p = p;
  e.luz = luzT0 < 0 ? 0 : acende(Math.min(1, (agora - luzT0) / DUR_LUZ));
  // la página de abajo: el pie de la escena se va cuando empieza a subir, y con la escena tapada entera el 3D se congela
  const y = rolagem.lenis ? rolagem.lenis.animatedScroll : window.scrollY;
  const fim = rolagem.limite();
  html.classList.toggle('passou', y > fim + innerHeight * 0.12);
  html.classList.toggle('na-pagina', y > pagina.offsetTop + innerHeight * 0.34 - 90);
  const coberto = y > pagina.offsetTop + innerHeight * 0.34;
  e.parado = caso.congelado || !!paineis.aberto || coberto;
  palco.quadro();

  const focado = e.parado || e.luz < 0.5 ? null : e.focado;
  etiqueta.mostra(focado ? focado.userData.projeto : null);
  etiqueta.passo(dt);
  html.classList.toggle('mira', !!focado);
  // el título sale por hito, justo al comienzo del descenso, y vuelve cuando la página regresa arriba
  hero.classList.toggle('fora', p > 0.03);
  requestAnimationFrame(laco);
}
requestAnimationFrame(laco);

if (import.meta.env.DEV) window.__magma = { palco, rolagem, caso, paineis, AJUSTE };
