// Barra de scroll propia: la nativa queda escondida (base.css), porque ocupa ancho y, en Windows y en Mac con la
// barra siempre visible, dibuja un riel claro encima de la escena. Esta flota encima, sin riel: un hilo que aparece
// al hacer scroll y desaparece poco después de parar; con el mouse, se engrosa al pasar y se puede arrastrar.
// Sirve a la página (sin `caixa`, con Lenis en desktop) y a las cajas que se desplazan por su cuenta (el case y los paneles):
// `caixa` es el elemento que se desplaza y `dentro` es donde vive la barra (un elemento fijo del tamaño de la pantalla).
export function criaBarra({ caixa = null, dentro = document.body, lenis = null } = {}) {
  const html = document.documentElement;
  const barra = document.createElement('div');
  barra.className = caixa ? 'rolagem' : 'rolagem rolagem-pagina';
  barra.setAttribute('aria-hidden', 'true');
  barra.innerHTML = '<div class="rolagem-alca"></div>';
  dentro.append(barra);
  const alca = barra.firstChild;

  let espera = 0;
  let h = 0; // altura del agarre
  const alto = () => (caixa ? caixa.clientHeight : innerHeight);
  const limite = () => Math.max(0, (caixa ? caixa.scrollHeight : html.scrollHeight) - alto());
  const pos = () => (caixa ? caixa.scrollTop : lenis ? lenis.scroll : scrollY);

  function desenha() {
    const max = limite();
    barra.classList.toggle('vazia', max < 2);
    if (max < 2) return;
    const trilho = barra.clientHeight;
    h = Math.max(40, trilho * (alto() / (max + alto())));
    alca.style.height = `${h}px`;
    alca.style.transform = `translate3d(0, ${((trilho - h) * Math.min(1, Math.max(0, pos() / max))).toFixed(1)}px, 0)`;
  }

  // aparece mientras se desplaza y desaparece poco después de parar
  function acorda() {
    desenha();
    barra.classList.add('acesa');
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (!barra.classList.contains('arrasto')) barra.classList.remove('acesa');
    }, 900);
  }

  if (caixa) caixa.addEventListener('scroll', acorda, { passive: true });
  else if (lenis) lenis.on('scroll', acorda);
  else addEventListener('scroll', acorda, { passive: true });
  addEventListener('resize', desenha);
  // el contenido cambia de altura (imágenes llegando, el case cambiando de proyecto): redibuja en el cuadro siguiente,
  // fuera del bucle del ResizeObserver
  let pedido = 0;
  const observa = new ResizeObserver(() => {
    cancelAnimationFrame(pedido);
    pedido = requestAnimationFrame(desenha);
  });
  observa.observe(caixa ? caixa.firstElementChild || caixa : document.body);
  if (caixa) observa.observe(caixa);
  desenha();

  // arrastrar: el recorrido del puntero se vuelve scroll en la proporción del riel
  let y0 = 0;
  let s0 = 0;
  alca.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    alca.setPointerCapture(e.pointerId);
    y0 = e.clientY;
    s0 = pos();
    barra.classList.add('arrasto', 'acesa');
  });
  alca.addEventListener('pointermove', e => {
    if (!barra.classList.contains('arrasto')) return;
    const y = s0 + ((e.clientY - y0) / Math.max(1, barra.clientHeight - h)) * limite();
    if (caixa) caixa.scrollTop = y;
    else if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else scrollTo(0, y);
  });
  const solta = () => {
    barra.classList.remove('arrasto');
    acorda();
  };
  alca.addEventListener('pointerup', solta);
  alca.addEventListener('pointercancel', solta);

  return { desenha };
}
