// Bounce: una landing page desplazable con el hombre 3D fijo en el centro de la pantalla del principio al final. Cada sección arma el mundo
// a su alrededor: las tarjetas de los grupos en órbita (hero), el manifiesto que se abre paso a su alrededor (Nosotros), el piso rojo con los nombres
// en onda (Modalidades), el horario y los planes en una hoja oscura que sube por encima de él, y los anillos de cromo de la
// inscripción al final. Un solo bucle de requestAnimationFrame: scroll, fondo, hombre, escenario e interfaz.
import { Palco } from './gl/palco.js';
import { carregaHomem } from './gl/homem.js';
import { criaOrbita } from './gl/orbita.js';
import { criaAneis } from './gl/aneis.js';
import { criaRastro } from './gl/rastro.js';
import { desenhaCartaz, esperaFontes } from './gl/cartazes.js';
import { criaFundo } from './fundo.js';
import { criaRolagem } from './rolagem.js';
import { baixa, proximoQuadro } from './carrega.js';
import { CARTOES } from './dados.js';
import { pilula } from './ui/pilula.js';
import { iniciaProxima } from './ui/proxima.js';
import { iniciaPainel } from './ui/painel.js';
import { iniciaTurmasUI } from './ui/turmas.js';
import { iniciaSobre } from './ui/sobre.js';
import { iniciaOnda } from './ui/onda.js';
import { iniciaGrade } from './ui/grade.js';
import { iniciaPlanos } from './ui/planos.js';
import { iniciaGravidade } from './ui/gravidade.js';
import { iniciaMenu } from './ui/menu.js';
import { scrollbar } from './ui/scrollbar.js';

const html = document.documentElement;
const reduzido = html.classList.contains('reduzido');
const celular = matchMedia('(max-width: 760px)').matches;
// pantalla vertical: celular, o tableta vertical (la regla de la tableta en tokens.css)
const emPe = matchMedia('(max-width: 760px), (max-width: 1100px) and (orientation: portrait)');
const abertura = document.querySelector('.abertura');
const linha = document.querySelector('.abertura__linha i');
const topo = document.querySelector('.topo');
const VERMELHO = '#f01810';
const PAPEL = '#0b0b0d'; // el piso fuera de Modalidades (--papel)
const VOLTA = Math.PI * 2;
// ancho del hombre sobre la altura (brazos abiertos)
const LARGURA_HOMEM = 0.83;
const limita = (v, a, b) => Math.max(a, Math.min(b, v));

// --- 1. lo que no depende del WebGL ---
iniciaProxima();
iniciaMenu();
iniciaPlanos();
const grade = iniciaGrade({ reduzido });
const rolagem = criaRolagem({ reduzido });
scrollbar({ lenis: rolagem.lenis });
const fundo = criaFundo(document.querySelector('.fundo'), { reduzido });
const sobre = iniciaSobre({ reduzido });
const onda = iniciaOnda({
  reduzido,
  aoEscolher: (id) => { grade.escolhe(id); rolagem.vai(grade.secao); },
});

// las secciones, en el orden de la página; las que tienen cuadro fijo guardan el espacio libre del hombre (medido en el resize)
const secoes = Object.fromEntries(['turmas', 'sobre', 'modalidades', 'grade', 'planos', 'matricula'].map((id) => {
  const el = document.getElementById(id);
  return [id, { id, el, quadro: el.querySelector('.quadro'), top: 0, h: 0, vao: null, visto: false }];
}));
const lista = Object.values(secoes);
// los textos del hero (rectángulos relativos al cuadro fijo): las tarjetas que pasan detrás de ellos se apagan
const textosHero = [...document.querySelectorAll('.festivais, .filtros, .turmas__titulo, .turmas__apoio')];
let zonasHero = [];
let zonaTopo = { x0: 0, x1: 0, y0: 0, y1: 0 };
const links = [...document.querySelectorAll('.topo__nav a, .menu__nav a')];

function mede() {
  const vh = innerHeight;
  const base = document.querySelector('main').offsetTop;
  const celularAgora = matchMedia('(max-width: 760px)').matches;
  const topoPx = topo.offsetHeight;
  for (const s of lista) {
    s.top = s.el.offsetTop + base;
    s.h = s.el.offsetHeight;
    if (!s.quadro) continue;
    // espacio: entre lo que queda arriba y lo que queda abajo del hombre en esta escena (medido en el cuadro de cada pieza, que es
    // lo que queda fijo a la pantalla)
    let cima = topoPx + 6, baixo = vh - 6;
    // data-vao vale siempre; data-vao-pe, en la pantalla vertical (celular y tableta); data-vao-cel, solo en el celular
    const marcados = [
      ...s.el.querySelectorAll('[data-vao]'),
      ...(emPe.matches ? s.el.querySelectorAll('[data-vao-pe]') : []),
      ...(celularAgora ? s.el.querySelectorAll('[data-vao-cel]') : []),
    ];
    for (const el of marcados) {
      const lado = el.dataset.vao ?? el.dataset.vaoPe ?? el.dataset.vaoCel;
      const r = el.getBoundingClientRect();
      const q = el.closest('.quadro').getBoundingClientRect();
      // el translate de la entrada ([data-entra]) no cuenta
      const ajuste = el.hasAttribute('data-entra') && !el.classList.contains('visto') ? 16 : 0;
      if (lado === 'cima') cima = Math.max(cima, r.bottom - ajuste - q.top + 10);
      else baixo = Math.min(baixo, r.top - ajuste - q.top - 10);
    }
    s.vao = { cima, baixo };
  }
  // la barra superior es fija: la tarjeta que sube por detrás de la navegación también se apaga
  zonaTopo = { x0: 0, x1: innerWidth, y0: -400, y1: topoPx - 8 };
  const q = secoes.turmas.quadro.getBoundingClientRect();
  zonasHero = textosHero.map((el) => {
    const r = el.getBoundingClientRect();
    const ajuste = el.hasAttribute('data-entra') && !el.classList.contains('visto') ? 16 : 0;
    return { x0: r.left - 12, x1: r.right + 12, y0: r.top - ajuste - q.top - 10, y1: r.bottom - ajuste - q.top + 10 };
  }).filter((z) => z.x1 - z.x0 > 30 && z.y1 - z.y0 > 30);
}

// --- 2. descarga todo (hombre, fotos y fuente), con la línea mostrando los bytes ---
const usados = CARTOES.filter((c) => !celular || c.leve);
const fotos = usados.filter((c) => c.img);
let palco = null, homem = null, orbita = null, aneis = null, rastro = null;
// con el panel de un grupo abierto, el mouse encima de él no enciende el rastro en el hombre de abajo
let painelAberto = false;
try {
  const [glb, ...fotosBlob] = await baixa(
    [
      { url: `3d/${celular ? 'homem-leve' : 'homem'}.glb`, peso: celular ? 500e3 : 1340e3 },
      ...fotos.map((c) => ({ url: `img/cartoes/${c.img}.webp`, peso: 105e3 })),
    ],
    (p) => { linha.style.transform = `scaleX(${p.toFixed(3)})`; },
  );
  await esperaFontes();
  if (!glb) throw new Error('el modelo del hombre no se descargó');

  // --- 3. arma el escenario (las fotos se vuelven ImageBitmap ya al tamaño de la tarjeta, fuera del hilo principal) ---
  palco = new Palco(document.querySelector('.palco'), { celular });
  homem = await carregaHomem(await glb.arrayBuffer(), palco.renderer);
  palco.cena.add(homem.raiz);
  const largura = celular ? 512 : 768;
  const bitmaps = await Promise.all(fotosBlob.map((b) => (b ? createImageBitmap(b, { resizeWidth: largura, resizeQuality: 'high' }) : null)));
  const cartoes = [];
  for (const c of usados) {
    if (c.img) {
      const bm = bitmaps[fotos.indexOf(c)];
      if (bm) cartoes.push({ dado: c, bitmap: bm, src: `img/cartoes/${c.img}.webp` });
    } else {
      cartoes.push({ dado: c, canvas: desenhaCartaz(c.cartaz, largura / 1024) });
    }
  }

  const painel = iniciaPainel({
    aoAbrir: () => { orbita.pausa(true); rolagem.para(true); painelAberto = true; },
    aoFechar: () => { orbita.pausa(false); rolagem.para(false); painelAberto = false; },
    aoVerGrade: (m) => { grade.escolhe(m); rolagem.vai(grade.secao); },
  });
  async function abreCartao(dado, de) {
    const c = cartoes.find((x) => x.dado === dado);
    if (!c) return;
    if (!c.src) {
      // cartel: se vuelve imagen una sola vez
      const blob = await new Promise((r) => c.canvas.toBlob(r, 'image/webp', 0.9));
      c.src = URL.createObjectURL(blob);
    }
    const fonte = c.bitmap ?? c.canvas;
    painel.abre(dado, { src: c.src, largura: fonte.width, altura: fonte.height, alt: `${dado.titulo}: ${dado.subtitulo}` }, de);
  }

  orbita = criaOrbita({
    palco, homem, cartoes, celular, reduzido, pilula,
    quadro: secoes.turmas.quadro,
    aoAbrir: (dado, de) => abreCartao(dado, de),
  });
  iniciaTurmasUI({ cartoes, orbita, reduzido, abre: (dado, de) => abreCartao(dado, de) });
  aneis = criaAneis({ palco, celular, reduzido, rodape: document.querySelector('.rodape'), contatos: document.querySelector('.contato--esq') });
  iniciaGravidade({ aoMudar: (sim) => aneis.gravidade(sim) });
  // el rastro del cursor en el hombre (sin media precisión en el destino, la página sigue sin él)
  rastro = criaRastro({ palco, homem, celular, reduzido });

  // --- 4. compila los shaders y sube las texturas de a poco (una por cuadro, sin trabar la apertura) ---
  await palco.renderer.compileAsync(palco.cena, palco.camera);
  await rastro?.prepara();
  await proximoQuadro();
  for (const c of orbita.lista) {
    palco.renderer.initTexture(c.textura);
    await proximoQuadro();
  }
} catch (erro) {
  // sin WebGL (o sin el modelo), la página continúa: texto, horario, planes y contacto
  console.error('[bounce]', erro);
  palco = null;
  html.classList.add('sem-3d');
}

// --- 5. el bucle ---
mede();
let vh = innerHeight;
const aoRedimensionar = () => {
  vh = innerHeight;
  mede();
  medeSobre();
  aneis?.mede(secoes.matricula.vao, alvoNoVao(secoes.matricula).y);
};
addEventListener('resize', aoRedimensionar);
new ResizeObserver(() => requestAnimationFrame(aoRedimensionar)).observe(document.querySelector('main'));

// el hombre en una sección: tamaño y altura que caben en su espacio
function alvoNoVao(s) {
  const v = s.vao ?? { cima: 0, baixo: vh };
  const pm = palco.mundo.pxParaMundo;
  const margem = celular ? 14 : 40;
  const altura = Math.min(2, (v.baixo - v.cima) * pm * 0.96, ((innerWidth - 2 * margem) * pm) / LARGURA_HOMEM);
  return { escala: altura / 2, y: palco.mundoY((v.cima + v.baixo) / 2) };
}
// las letras del manifiesto: dónde queda cada una (después de las fuentes, que cambian el ancho)
const medeSobre = () => sobre.mede();
medeSobre();
document.fonts?.ready.then(medeSobre);
aneis?.mede(secoes.matricula.vao, alvoNoVao(secoes.matricula).y);

// el tope del cuadro fijo de una sección, en la pantalla: sube desde abajo, se queda en 0 mientras está fijo, después sube con la página
const quadroTop = (s, y) => Math.min(Math.max(s.top - y, 0), s.top + s.h - vh - y);

let yAnt = rolagem.pos();
let vel = 0;
let tAnt = performance.now();
let tempo = 0;
let atual = 'turmas';
let vermelho = false;
let giroMod = 0; // el giro del hombre en Modalidades (por tiempo)
let aberto = false;
let navAtual = null;

function quadro(agora) {
  const dt = Math.min((agora - tAnt) / 1000, 1 / 20);
  tAnt = agora;
  tempo += dt;
  rolagem.raf(agora);
  const y = rolagem.pos();
  const dy = y - yAnt;
  yAnt = y;
  vel += ((dt > 0 ? dy / dt : 0) - vel) * Math.min(1, dt * 10);

  // la sección en el centro de la pantalla
  const meio = y + vh / 2;
  const naTela = lista.find((s) => meio >= s.top && meio < s.top + s.h) ?? secoes.matricula;
  if (naTela.quadro) atual = naTela.id;
  // el centro de la pantalla en la hoja (horario, planes) con su borde todavía subiendo: la escena que aparece arriba es la de
  // Modalidades (volviendo de la Inscripción, el hombre ya está en ella antes de que la hoja baje)
  else if (y < secoes.grade.top) atual = 'modalidades';

  // entrada del texto de cada sección cuando llega (y se queda)
  for (const s of lista) {
    if (s.visto || s.id === 'turmas' || s.top - y > vh * 0.8) continue;
    s.visto = true;
    s.el.querySelectorAll('[data-entra]').forEach((el, i) => setTimeout(() => el.classList.add('visto'), i * 90));
  }

  // el piso: rojo en Modalidades; el cambio en píxeles en una marca (la sección llega al centro de la pantalla). Debajo de la hoja
  // (horario y planes) el color cambia sin que nadie lo vea
  const mod = secoes.modalidades, gr = secoes.grade, pl = secoes.planos;
  const quer = y >= mod.top - vh * 0.5 && y < gr.top;
  if (quer !== vermelho) {
    vermelho = quer;
    const coberto = gr.top - y < vh * 0.1 && pl.top + pl.h - y > vh;
    fundo.trocaPara(quer ? VERMELHO : PAPEL, {
      dir: dy >= 0 ? 1 : -1,
      imediato: coberto,
      aoMeio: () => html.classList.toggle('chao-vermelho', quer),
    });
  }
  fundo.quadro();

  // la barra superior gana fondo blanco encima de la hoja; el enlace de la sección en pantalla queda marcado
  const folhaTop = gr.top - y, folhaFim = pl.top + pl.h - y;
  topo.classList.toggle('na-folha', folhaTop <= topo.offsetHeight / 2 && folhaFim >= topo.offsetHeight / 2);
  if (naTela.id !== navAtual) {
    navAtual = naTela.id;
    for (const a of links) a.setAttribute('aria-current', a.getAttribute('href') === `#${navAtual}` ? 'true' : 'false');
  }

  // Modalidades
  const modTop = quadroTop(mod, y);
  onda.empurra(modTop < vh && modTop > -vh ? dy : 0);
  onda.atualiza(dt, modTop < vh && modTop > -vh);

  if (palco && homem) {
    // el hombre: tamaño y altura del espacio de la sección, y hacia dónde mira
    const pm = palco.mundo.pxParaMundo;
    const mTop = quadroTop(secoes.matricula, y);
    // después de que la hoja cubre la pantalla, el hombre se sube al cuadro de la inscripción: sube junto con ella cuando los
    // planes salen (el llamado nunca atraviesa su cuerpo). El cambio ocurre debajo de la hoja, sin que nadie lo vea
    const carona = y >= gr.top;
    const cena = carona ? 'matricula' : atual;
    // el giro que la mano dio en el hero no pasa a las otras secciones: vuelve de frente por la vuelta más corta
    if (cena !== 'turmas') homem.devolveGiro();
    const a = alvoNoVao(secoes[cena]);
    // en la pantalla vertical, en Modalidades, queda un poco a la derecha y más pequeño: los nombres empiezan en el margen izquierdo
    const deLado = emPe.matches && cena === 'modalidades';
    homem.alvo.x = deLado ? 0.08 * innerWidth * pm : 0;
    homem.alvo.y = a.y;
    // en Nosotros queda más pequeño: las líneas del manifiesto se leen completas arriba y abajo de él
    homem.alvo.escala = a.escala * (deLado ? 0.9 : cena === 'sobre' ? (emPe.matches ? 0.62 : 0.6) : 1);
    if (carona) {
      homem.x.x = 0;
      homem.y.x = a.y;
      homem.escala.x = a.escala;
      homem.x.v = homem.y.v = homem.escala.v = 0;
      homem.desvioY = -mTop * pm;
    } else {
      // cuando la hoja del horario sube, la escena de Modalidades sale completa: el hombre sube pegado a su cuadro, sin resorte
      homem.desvioY = cena === 'modalidades' && modTop < 0 ? -modTop * pm : 0;
    }
    if (cena === 'modalidades' && !reduzido) {
      // una vuelta lenta por tiempo (~20°/s), dos como máximo, frenando al final
      const resta = 2 * VOLTA - giroMod;
      giroMod += Math.min(0.35, resta * 0.6) * dt;
    } else if (giroMod !== 0) {
      // fuera de Modalidades, vuelve de frente por la vuelta más cercana: quita las vueltas completas del ángulo actual y
      // del objetivo al mismo tiempo (girar 360° no cambia nada en la pantalla), y el resorte solo recorre lo que falta
      homem.yaw.x -= Math.round(giroMod / VOLTA) * VOLTA;
      giroMod = 0;
    }
    homem.alvo.yaw = giroMod;
    if (aberto) homem.atualiza(dt, tempo, { ponteiro: palco.ponteiro, vel, reduzido });

    // el manifiesto de Nosotros pasando por el hombre: las letras cerca de la silueta se abren paso
    const so = secoes.sobre;
    if (so.top - y < vh && so.top + so.h - y > 0) {
      const { pontos, caixa } = aberto ? homem.projetaSilhueta(palco) : { pontos: null, caixa: null };
      sobre.atualiza(dt, { topoTela: so.top - y, pontos, caixa });
    }

    // el anillo del hero se mueve con su cuadro; los anillos, con el de la inscripción
    const tTop = quadroTop(secoes.turmas, y);
    orbita.empurra(tTop === 0 ? dy : 0);
    orbita.atualiza(dt, tempo, {
      ancoraY: alvoNoVao(secoes.turmas).y - tTop * pm,
      mostra: aberto && tTop > -vh,
      zonas: [...zonasHero.map((z) => ({ x0: z.x0, x1: z.x1, y0: z.y0 + tTop, y1: z.y1 + tTop })), zonaTopo],
    });
    aneis.atualiza(dt, tempo, { ancoraY: alvoNoVao(secoes.matricula).y - mTop * pm, mostra: mTop < vh });

    // la hoja cubriendo toda la pantalla: no aparece nada del escenario, no dibuja
    const coberto = folhaTop <= 0 && folhaFim >= vh;
    rastro?.atualiza(dt, tempo, { pode: aberto && !coberto && !painelAberto });
    if (!coberto) {
      palco.desenha();
      rastro?.desenha();
    }
  }
  pilula.quadro();
  requestAnimationFrame(quadro);
}

// --- 6. abre: la marca cae y desaparece, el hombre cae desde arriba y rebota, y el texto del hero entra ---
if (homem) {
  homem.alvo = { ...homem.alvo, ...alvoNoVao(secoes.turmas) };
  homem.assenta();
  if (!reduzido) homem.cai(3.6 / Math.max(homem.alvo.escala, 0.4));
}
requestAnimationFrame(quadro);
await proximoQuadro();
aberto = true;
html.classList.remove('abrindo');
abertura.classList.add('saindo');
setTimeout(() => abertura.remove(), 1300);
const hero = [...secoes.turmas.el.querySelectorAll('[data-entra]')];
hero.forEach((el, i) => setTimeout(() => el.classList.add('visto'), (reduzido ? 0 : 520) + i * 110));
secoes.turmas.visto = true;
// una dirección con #sección abre ya en ella
const alvoInicial = location.hash && document.getElementById(location.hash.slice(1));
if (alvoInicial && alvoInicial.id !== 'turmas') rolagem.vai(alvoInicial, { imediato: true });

// gancho para las revisiones headless (capturas, vista previa en video)
window.__bounce = { palco, homem, orbita, aneis, rastro, rolagem, secoes, fundo };
