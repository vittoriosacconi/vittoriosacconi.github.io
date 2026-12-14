// Las píldoras de cada panel y el cambio de escena.
// - Con más de cuatro ítems el riel es un bucle sin fin (copias de los ítems en las dos puntas). En la pantalla grande el
//   ítem activo queda siempre en el SEGUNDO lugar, con el anterior a la vista; en el celular queda al centro.
// - Elegir un ítem apaga la escena (145 ms, en cascada), cambia las imágenes y los textos ya cargados y la enciende de
//   nuevo (440 ms de opacidad y 560 ms creciendo de 0.95 a 1): primero los ingredientes sueltos, luego el plato y,
//   al final, las calcomanías y la línea de ingredientes.
// - Si la imagen de un ítem no existe (nombre equivocado en el config.js), la escena se queda donde estaba, la fila
//   vuelve al ítem que está en pantalla y la consola dice qué archivo faltó.
import { CARDAPIO, produto, peca } from '../config.js';
import { reduzido } from './rolagem.js';

const VISIVEIS = 4;
// el cambio de escena: tiempos (ms), el retraso entre un actor y el siguiente (ms) y el tamaño desde el que la escena vuelve a crecer
const TROCA = { sai: 145, cascataSai: 12, entra: 440, cresce: 560, cascataEntra: 32, escala: 0.95 };
// el riel de las píldoras se desliza en 410 ms (src/styles/cardapio.css); la vuelta de la copia al ítem espera un poco más
const VOLTA_DO_TRILHO = 480;
// cuántos px de arrastre hacia el lado cambian de ítem
const ARRASTO = 42;
const estreita = matchMedia('(max-width: 767.98px)');

// —— imágenes: cada dirección se descarga y se decodifica una sola vez ——
const baixadas = new Map();
function carrega(url) {
  if (!baixadas.has(url)) {
    baixadas.set(url, new Promise((ok, falha) => {
      const imagem = new Image();
      const relogio = setTimeout(() => falha(new Error('la imagen tardó demasiado')), 12000);
      imagem.onload = () => { clearTimeout(relogio); Promise.resolve(imagem.decode?.()).catch(() => {}).then(() => ok(url)); };
      imagem.onerror = () => { clearTimeout(relogio); falha(new Error(`no cargó ${url}`)); };
      imagem.src = url;
    }).catch((erro) => { baixadas.delete(url); throw erro; }));
  }
  return baixadas.get(url);
}
const enderecos = (item) => [...item.pecas.map(peca), produto(item.id)];

function cena(painel, categoria) {
  const imagens = [...painel.querySelectorAll('[data-peca] img'), painel.querySelector('[data-produto] img')];
  const textos = [painel.querySelector('[data-selos]'), painel.querySelector('[data-ingredientes]')].filter(Boolean);
  const atores = [...imagens, ...textos];
  const repouso = atores.map((el) => Number(getComputedStyle(el).opacity));
  const aviso = painel.querySelector('[data-status]');
  let pedido = 0, mostrado = 0, versao = 0, animacoes = [];

  const cancela = () => { animacoes.forEach((a) => a.cancel()); animacoes = []; };

  function anima(saindo) {
    if (reduzido || typeof Element.prototype.animate !== 'function') return Promise.resolve();
    return Promise.all(atores.map((el, i) => {
      const opacidade = repouso[i];
      const atraso = i * (saindo ? TROCA.cascataSai : TROCA.cascataEntra);
      const pequeno = { transform: `scale(${TROCA.escala})` };
      const some = el.animate(saindo ? [{ opacity: opacidade }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: opacidade }], {
        duration: saindo ? TROCA.sai : TROCA.entra, delay: atraso,
        easing: saindo ? 'ease-in' : 'cubic-bezier(.16,1,.3,1)', fill: 'both',
      });
      const cresce = el.animate(saindo ? [{ transform: 'scale(1)' }, pequeno] : [pequeno, { transform: 'scale(1)' }], {
        duration: saindo ? TROCA.sai : TROCA.cresce, delay: atraso,
        easing: 'cubic-bezier(.16,1,.3,1)', composite: 'add', fill: 'both',
      });
      animacoes.push(some, cresce);
      return Promise.all([some.finished, cresce.finished]).catch(() => {});
    }));
  }

  function escreve(item) {
    const urls = enderecos(item);
    imagens.forEach((img, i) => { img.src = urls[i]; });
    imagens[imagens.length - 1].alt = item.nome;
    const selos = painel.querySelector('[data-selos]');
    if (selos) selos.replaceChildren(...item.selos.map((texto) => Object.assign(document.createElement('li'), { textContent: texto })));
    const ingredientes = painel.querySelector('[data-ingredientes]');
    if (ingredientes) ingredientes.textContent = item.ingredientes.join(' · ');
  }

  async function mostra(indice) {
    const item = categoria.itens[indice];
    if (!item || pedido === indice) return;
    pedido = indice;
    const senha = ++versao;
    cancela();
    if (mostrado === indice) { painel.removeAttribute('aria-busy'); return; }
    painel.setAttribute('aria-busy', 'true');
    try {
      await Promise.all(enderecos(item).map(carrega));
      if (senha !== versao) return;
      await anima(true);
      if (senha !== versao) return;
      escreve(item);
      mostrado = indice;
      cancela();
      await anima(false);
      if (senha !== versao) return;
      cancela();
      painel.removeAttribute('aria-busy');
      if (aviso) aviso.textContent = `${item.nome}: ${item.ingredientes.join(', ')}.`;
    } catch (erro) {
      if (senha !== versao) return;
      cancela();
      pedido = mostrado;
      painel.removeAttribute('aria-busy');
      if (aviso) aviso.textContent = 'Las imágenes de este ítem no cargaron. Inténtalo de nuevo.';
      console.error(`[menú] "${item.nome}": ${erro?.message ?? 'imagen no disponible'}. Revisa los nombres en src/config.js y los archivos en public/img/.`);
      return false;
    }
  }

  return {
    mostra,
    atual: () => mostrado,
    aquece: (indice) => { const item = categoria.itens[indice]; if (item) enderecos(item).forEach((u) => carrega(u).catch(() => {})); },
  };
}

function seletor(painel, categoria) {
  const raiz = painel.querySelector('[data-seletor]');
  const janela = raiz.querySelector('[data-janela]');
  const trilho = raiz.querySelector('[data-trilho]');
  const originais = [...trilho.querySelectorAll(':scope > [data-indice]')];
  const total = originais.length;
  if (!total) return;
  const palco = cena(painel, categoria);
  const resto = (v, d = total) => ((v % d) + d) % d;

  // las copias nacen en un documento aparte, que no descarga nada: una <img> clonada directo en la página empieza a
  // descargarse al instante, aun con loading="lazy", y las miniaturas de todos los paneles llegarían juntas al abrir
  const forno = document.implementation.createHTMLDocument('');
  const copia = (pilula) => {
    const c = forno.importNode(pilula, true);
    c.dataset.copia = 'true';
    c.setAttribute('aria-hidden', 'true');
    c.removeAttribute('role');
    c.removeAttribute('aria-selected');
    c.tabIndex = -1;
    return c;
  };
  trilho.prepend(...originais.map(copia));
  trilho.append(...originais.map(copia));
  const todas = [...trilho.children];

  let ativo = 0; // posición "virtual": puede pasar de total-1 o quedar negativa mientras el riel se desliza
  let relogio = 0;
  let toque = null;

  // en la pantalla grande, hasta cuatro ítems caben completos: el riel no avanza y las copias desaparecen
  const emLaco = () => estreita.matches || total > VISIVEIS;

  function posiciona(comAnimacao = true) {
    trilho.classList.toggle('sem-transicao', !comAnimacao);
    const laco = emLaco();
    for (const pilula of todas) if (pilula.dataset.copia) pilula.hidden = !laco;
    if (!laco) { trilho.style.transform = 'none'; return; }
    const casa = todas[total + ativo - (estreita.matches ? 0 : 1)];
    if (!casa) return;
    const desvio = estreita.matches
      ? janela.clientWidth / 2 - (casa.offsetLeft + casa.offsetWidth / 2)
      : -casa.offsetLeft;
    trilho.style.transform = `translate3d(${desvio}px, 0, 0)`;
  }

  // después de deslizarse a una copia, vuelve sin animación al ítem de verdad
  function normaliza() {
    if (ativo >= 0 && ativo < total) return;
    ativo = resto(ativo);
    posiciona(false);
    trilho.getBoundingClientRect();
    requestAnimationFrame(() => trilho.classList.remove('sem-transicao'));
  }

  function escolhe(virtual, comAnimacao = true) {
    ativo = emLaco() ? Number(virtual) : resto(Number(virtual));
    const indice = resto(ativo);
    for (const pilula of todas) {
      const eAtiva = Number(pilula.dataset.indice) === indice;
      pilula.classList.toggle('ativa', eAtiva);
      if (!pilula.dataset.copia) {
        pilula.setAttribute('aria-selected', String(eAtiva));
        pilula.tabIndex = eAtiva ? 0 : -1;
      }
    }
    posiciona(comAnimacao && !reduzido);
    clearTimeout(relogio);
    relogio = setTimeout(normaliza, comAnimacao ? VOLTA_DO_TRILHO : 0);
    // no se pudo mostrar (falta una imagen): la fila vuelve al ítem que sigue en pantalla
    Promise.resolve(palco.mostra(indice)).then((deu) => { if (deu === false) escolheItem(palco.atual()); });
  }

  // va al ítem por el camino más corto del bucle
  function escolheItem(indice) {
    const voltas = Math.round((ativo - indice) / total);
    escolhe(indice + voltas * total);
  }

  trilho.addEventListener('click', (evento) => {
    const pilula = evento.target.closest('[data-indice]');
    if (pilula && trilho.contains(pilula)) escolheItem(Number(pilula.dataset.indice));
  });
  raiz.querySelector('[data-anterior]')?.addEventListener('click', () => escolhe(ativo - 1));
  raiz.querySelector('[data-proximo]')?.addEventListener('click', () => escolhe(ativo + 1));
  trilho.addEventListener('transitionend', (evento) => { if (evento.target === trilho) normaliza(); });

  originais.forEach((pilula) => pilula.addEventListener('keydown', (evento) => {
    const passo = evento.key === 'ArrowLeft' ? -1 : evento.key === 'ArrowRight' ? 1 : 0;
    if (!passo) return;
    evento.preventDefault();
    escolhe(ativo + passo);
    originais[resto(ativo)]?.focus({ preventScroll: true });
  }));

  // arrastrar el riel hacia el lado cambia de ítem
  janela.addEventListener('pointerdown', (evento) => { toque = evento.clientX; });
  janela.addEventListener('pointerup', (evento) => {
    if (toque === null) return;
    const distancia = evento.clientX - toque;
    toque = null;
    if (Math.abs(distancia) >= ARRASTO) escolhe(ativo + (distancia < 0 ? 1 : -1));
  });
  janela.addEventListener('pointercancel', () => { toque = null; });

  // pasar el mouse (o el foco) por una píldora ya trae sus imágenes
  const aquece = (evento) => {
    const pilula = evento.target.closest?.('[data-indice]');
    if (pilula) palco.aquece(Number(pilula.dataset.indice));
  };
  trilho.addEventListener('pointerover', aquece, { passive: true });
  trilho.addEventListener('focusin', aquece);

  new ResizeObserver(() => posiciona(false)).observe(janela);
  estreita.addEventListener?.('change', () => { ativo = resto(ativo); posiciona(false); });
  escolhe(0, false);
  // cuando el panel se acerca a la pantalla, los vecinos del ítem abierto ya pasan a la memoria:
  // el primer cambio no espera descarga (y nada de esto pesa al abrir la página)
  if ('IntersectionObserver' in window) {
    const olho = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return;
      olho.disconnect();
      palco.aquece(1 % total);
      palco.aquece(total - 1);
    }, { rootMargin: '240px' });
    olho.observe(painel);
  }
  addEventListener('load', () => posiciona(false), { once: true });
  requestAnimationFrame(() => requestAnimationFrame(() => { posiciona(false); trilho.classList.remove('sem-transicao'); }));
}

export function iniciaSeletores() {
  for (const painel of document.querySelectorAll('[data-painel]')) {
    const categoria = CARDAPIO.find((c) => c.id === painel.dataset.painel);
    if (categoria) seletor(painel, categoria);
  }
}
