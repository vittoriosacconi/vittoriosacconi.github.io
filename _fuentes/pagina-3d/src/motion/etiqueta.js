// La etiqueta que acompaña al cursor sobre una tarjeta: miniatura, nombre y tipo. Sigue el mouse con un resorte corto y
// se voltea hacia el otro lado cerca del borde de la pantalla.
export function criaEtiqueta() {
  const el = document.querySelector('.etiqueta');
  const img = el.querySelector('.etiqueta-img');
  const nome = el.querySelector('.etiqueta-nome');
  const tipo = el.querySelector('.etiqueta-tipo');
  let atual = null;
  let x = 0, y = 0, sx = 0, sy = 0, largura = 0;

  window.addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; }, { passive: true });

  function mostra(projeto) {
    if (projeto === atual) return;
    atual = projeto;
    if (!projeto) { el.classList.remove('vista'); return; }
    img.src = `./projetos/${projeto.id}/card-p.webp`;
    nome.textContent = projeto.nome;
    tipo.textContent = projeto.tipo;
    if (!el.classList.contains('vista')) { sx = x; sy = y; }
    el.classList.add('vista');
    largura = el.offsetWidth;
  }

  function passo(dt) {
    if (!atual) return;
    const k = 1 - Math.exp(-dt * 18);
    sx += (x - sx) * k;
    sy += (y - sy) * k;
    const vira = sx + 18 + largura > innerWidth - 12;
    const ex = vira ? sx - 18 - largura : sx + 18;
    el.style.transform = `translate3d(${ex.toFixed(1)}px, ${(sy + 16).toFixed(1)}px, 0)`;
  }

  return { mostra, passo };
}
