// Los carteles de la escuela, dibujados en código (canvas): entran en las tarjetas que giran alrededor del hombre como si
// fueran fotos. Rojo, tinta y blanco, en la Mona Sans (ancha en las etiquetas, estrecha en los títulos). Textos de Danzas W.
const VERMELHO = '#f01810';
const TINTA = '#0b0b0d';
const BRANCO = '#ffffff';
const GELO = '#f3f3f1';
const FAMILIA = '"Mona Sans Variable", "Mona Sans", system-ui, sans-serif';

// ancho de la letra: la Mona Sans va de 75% a 125%. En el canvas, el ancho viene del ctx.fontStretch (WebKit lo ignora y
// dibuja en el ancho normal; la línea llena mide y ajusta el tamaño, así que el cartel sigue correcto)
const FONTES = {
  estreita: { peso: 820, largura: 'condensed' },
  larga: { peso: 700, largura: 'expanded' },
  media: { peso: 580, largura: 'semi-expanded' },
};
function usa(ctx, tipo, px) {
  const f = FONTES[tipo];
  ctx.font = `${f.peso} ${px}px ${FAMILIA}`;
  if ('fontStretch' in ctx) ctx.fontStretch = f.largura;
}

// escribe una línea estirando el tamaño hasta ocupar el ancho pedido
function linhaCheia(ctx, texto, tipo, x, y, largura, cor) {
  usa(ctx, tipo, 100);
  const px = (100 * largura) / ctx.measureText(texto).width;
  usa(ctx, tipo, px);
  ctx.fillStyle = cor;
  ctx.fillText(texto, x, y);
  return px;
}
function texto(ctx, t, tipo, px, x, y, cor, alinha = 'left') {
  usa(ctx, tipo, px);
  ctx.fillStyle = cor;
  ctx.textAlign = alinha;
  ctx.fillText(t, x, y);
  ctx.textAlign = 'left';
}
// el anillo de la marca (la elipse con el agujero arriba del centro, como una pelota achatada en el rebote)
function anel(ctx, cx, cy, rx, ry, cor, espessura = 0.36) {
  ctx.save();
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.ellipse(cx, cy - ry * 0.18, rx * (1 - espessura * 0.9), ry * (1 - espessura * 1.55), 0, 0, Math.PI * 2);
  ctx.fill('evenodd');
  ctx.restore();
}
function marca(ctx, x, y, cor) {
  ctx.save();
  ctx.strokeStyle = cor;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + 16, y + 33); ctx.lineTo(x + 30, y + 9); ctx.lineTo(x + 44, y + 33); ctx.lineTo(x + 57, y + 3);
  ctx.stroke();
  ctx.restore();
  texto(ctx, 'danzas w', 'larga', 36, x + 76, y + 32, cor);
}
// los círculos de color de los horarios de la escuela
function bola(ctx, cx, cy, r, cor) {
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}
function pixels(ctx, x0, y0, cols, rows, lado, cor, semente) {
  ctx.fillStyle = cor;
  let s = semente;
  const acaso = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (acaso() < 0.42 - (j / rows) * 0.3) ctx.fillRect(x0 + i * lado, y0 + j * lado, lado - 2, lado - 2);
  }
}

const CARTAZES = {
  aulao: { w: 1024, h: 1536, desenha(ctx, W, H) {
    ctx.fillStyle = VERMELHO;
    ctx.fillRect(0, 0, W, H);
    pixels(ctx, 0, 1040, 16, 8, 64, 'rgba(11,11,13,0.1)', 7);
    marca(ctx, 64, 64, BRANCO);
    texto(ctx, 'FUNES', 'larga', 34, W - 64, 96, TINTA, 'right');
    linhaCheia(ctx, 'RESERVÁ', 'estreita', 56, 560, W - 112, BRANCO);
    linhaCheia(ctx, 'TU LUGAR', 'estreita', 56, 900, W - 112, BRANCO);
    ctx.fillStyle = TINTA;
    ctx.fillRect(64, 1010, W - 128, 4);
    texto(ctx, 'CUPO LIMITADO', 'larga', 44, 64, 1110, TINTA);
    texto(ctx, 'DESDE 3 AÑOS HASTA ADULTOS MAYORES', 'media', 30, 64, 1170, BRANCO);
    texto(ctx, 'WHATSAPP 341 653-0378', 'media', 30, 64, 1222, BRANCO);
    bola(ctx, W - 190, H - 170, 110, TINTA);
  } },
  mostra: { w: 1024, h: 1536, desenha(ctx, W, H) {
    ctx.fillStyle = GELO;
    ctx.fillRect(0, 0, W, H);
    bola(ctx, W * 0.66, H * 0.57, 420, VERMELHO);
    marca(ctx, 64, 64, TINTA);
    texto(ctx, 'VIERNES', 'larga', 40, W - 64, 98, TINTA, 'right');
    linhaCheia(ctx, 'TEATRO', 'estreita', 56, 470, W - 112, TINTA);
    linhaCheia(ctx, 'INFANTIL', 'estreita', 56, 800, W - 112, BRANCO);
    texto(ctx, '17:30', 'estreita', 200, 64, 1270, TINTA);
    texto(ctx, 'HS · TODOS LOS VIERNES', 'larga', 38, 64, 1340, TINTA);
    texto(ctx, 'GUSTAVO COCHET 162A · FUNES', 'media', 30, 64, 1460, TINTA);
  } },
  intensivo: { w: 1024, h: 1024, desenha(ctx, W) {
    ctx.fillStyle = TINTA;
    ctx.fillRect(0, 0, W, W);
    pixels(ctx, 0, 0, 16, 16, 64, 'rgba(240,24,16,0.55)', 31);
    marca(ctx, 64, 64, BRANCO);
    linhaCheia(ctx, 'INFANTIL', 'estreita', 56, 560, W - 112, BRANCO);
    texto(ctx, 'DESDE 3 AÑOS', 'larga', 70, 60, 680, VERMELHO);
    ctx.fillStyle = BRANCO;
    ctx.fillRect(64, 760, W - 128, 4);
    texto(ctx, 'PREINICIACIÓN · INICIACIÓN', 'media', 36, 64, 840, BRANCO);
    texto(ctx, 'INFANTIL 1, 2 Y 3', 'media', 36, 64, 892, BRANCO);
  } },
  batalha: { w: 1024, h: 1536, desenha(ctx, W) {
    ctx.fillStyle = TINTA;
    ctx.fillRect(0, 0, W, 1536);
    marca(ctx, 64, 64, BRANCO);
    texto(ctx, 'MAR Y JUE', 'larga', 34, W - 64, 96, VERMELHO, 'right');
    linhaCheia(ctx, 'URBANO', 'estreita', 56, 520, W - 112, BRANCO);
    linhaCheia(ctx, 'KIDS', 'estreita', 50, 1020, W - 112, VERMELHO);
    ctx.fillStyle = VERMELHO;
    ctx.fillRect(0, 1180, W, 150);
    texto(ctx, '18 HS · 19 HS · ADOL 20 HS', 'larga', 46, W / 2, 1276, BRANCO, 'center');
    texto(ctx, 'ADOLESCENTES MAYORES DE 14', 'media', 32, 64, 1430, BRANCO);
  } },
};

// la fuente tiene que estar cargada antes de dibujar (si no, el canvas usa la del sistema)
export function esperaFontes() {
  const pesos = [580, 700, 820];
  return Promise.all(pesos.map((p) => document.fonts.load(`${p} 100px ${FAMILIA}`, 'AÑÉÍ×'))).catch(() => {});
}

export function desenhaCartaz(nome, escala = 1) {
  const c = CARTAZES[nome];
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(c.w * escala);
  canvas.height = Math.round(c.h * escala);
  const ctx = canvas.getContext('2d');
  ctx.scale(escala, escala);
  ctx.textBaseline = 'alphabetic';
  c.desenha(ctx, c.w, c.h);
  return canvas;
}
