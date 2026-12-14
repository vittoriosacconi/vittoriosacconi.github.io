// La píldora que sigue al cursor sobre lo que se puede hacer clic en el escenario (tarjetas, nombres)
const el = document.querySelector('.pilula');
const txt = el.querySelector('.pilula__texto');
let x = 0, y = 0, tx = 0, ty = 0, visivel = false, texto = '';

export const pilula = {
  mostra(t, px, py) {
    if (t !== texto) { texto = t; txt.textContent = t; }
    tx = px + 14;
    ty = py + 14;
    if (!visivel) {
      visivel = true;
      x = tx;
      y = ty;
      el.classList.add('visivel');
    }
  },
  esconde() {
    if (!visivel) return;
    visivel = false;
    el.classList.remove('visivel');
  },
  quadro() {
    x += (tx - x) * 0.4;
    y += (ty - y) * 0.4;
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  },
};
