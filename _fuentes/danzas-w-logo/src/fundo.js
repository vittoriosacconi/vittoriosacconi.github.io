// El fondo de la página: un canvas 2D fijo a la pantalla, detrás de todo (el hombre y las secciones pasan por encima). Pinta el color del
// piso, liso, y cambia el color en bloques de píxel que barren la pantalla, con una franja de tinta en la frontera. El cambio es por tiempo (~0.8 s), disparado por una marca del scroll (main.js).
const TINTA = '#f2f2ee'; // la franja de la frontera, en el color del texto
const suaviza = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function criaFundo(canvas, { reduzido }) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const toque = matchMedia('(hover: none)').matches;
  let w = 0, h = 0, dpr = 1, lado = 18, cols = 0, rows = 0;
  let ruido = new Float32Array(0);
  let cor = '#0b0b0d';
  let troca = null;
  let sujo = true;

  function mede() {
    const novoW = innerWidth, novoH = canvas.clientHeight || innerHeight;
    // en el táctil, la barra del navegador que desaparece y vuelve no rehace el canvas (solo cambia la altura, y poco)
    if (toque && novoW === w && Math.abs(novoH - h) < 120) return;
    w = novoW;
    h = novoH;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    lado = w < 760 ? 14 : 18;
    cols = Math.ceil(w / lado);
    rows = Math.ceil(h / lado);
    // azar fijo por bloque: la frontera sale dentada, siempre igual
    ruido = new Float32Array(cols * rows);
    let s = 7;
    for (let i = 0; i < ruido.length; i++) ruido[i] = (s = (s * 16807) % 2147483647) / 2147483647;
    sujo = true;
  }
  mede();
  addEventListener('resize', mede);

  // cambia el color del piso: dir 1 = los bloques suben desde el pie de la pantalla (bajando); -1 = bajan desde arriba
  function trocaPara(para, { dir = 1, imediato = false, aoMeio } = {}) {
    if (troca) {
      // un cambio en medio de otro: el anterior termina en el acto
      cor = troca.para;
      troca.aoMeio?.();
      troca = null;
    }
    if (para === cor) { aoMeio?.(); return; }
    if (imediato || reduzido) {
      cor = para;
      aoMeio?.();
      sujo = true;
      return;
    }
    troca = { de: cor, para, t0: performance.now(), dur: 820, dir, aoMeio, meio: false };
  }

  function quadro() {
    if (!troca && !sujo) return;
    sujo = false;

    const W = canvas.width, H = canvas.height;
    let k = 1;
    if (troca) {
      k = Math.min((performance.now() - troca.t0) / troca.dur, 1);
      if (!troca.meio && k >= 0.5) { troca.meio = true; troca.aoMeio?.(); }
    }
    ctx.fillStyle = troca ? troca.de : cor;
    ctx.fillRect(0, 0, W, H);

    if (troca) {
      const banda = 0.09;
      const K = suaviza(k) * (1 + banda);
      for (let j = 0; j < rows; j++) {
        const s = troca.dir > 0 ? (rows - 1 - j) / Math.max(1, rows - 1) : j / Math.max(1, rows - 1);
        const y0 = Math.round(j * lado * dpr), y1 = Math.round((j + 1) * lado * dpr);
        for (let i = 0; i < cols; i++) {
          const th = s * 0.8 + ruido[j * cols + i] * 0.2;
          if (th >= K) continue;
          ctx.fillStyle = th < K - banda ? troca.para : TINTA;
          const x0 = Math.round(i * lado * dpr), x1 = Math.round((i + 1) * lado * dpr);
          ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        }
      }
      if (k >= 1) {
        cor = troca.para;
        troca = null;
        sujo = true;
      }
    }
  }

  return {
    trocaPara,
    quadro,
    get cor() { return troca ? troca.para : cor; },
    get trocando() { return !!troca; },
  };
}
