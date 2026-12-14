// Barra de scroll propia, solo en la computadora (mouse). La nativa queda oculta (styles/base.css) porque ocupa ancho:
// con ella, el margen derecho queda más grande que el izquierdo y la página salta de lado cuando el panel traba el scroll.
// Esta flota encima, sin riel: un hilo que aparece al desplazarse y desaparece con la página quieta; se engrosa cuando el cursor
// pasa y se puede arrastrar. En el táctil la barra es la del dispositivo, que ya flota sin ocupar ancho.
export function scrollbar({ lenis }) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const html = document.documentElement;
  const barra = document.createElement('div');
  barra.className = 'rolagem';
  barra.setAttribute('aria-hidden', 'true');
  barra.innerHTML = '<div class="rolagem__alca"></div>';
  document.body.append(barra);
  const alca = barra.firstChild;

  let espera;
  let h = 0; // altura de la manija
  const limite = () => Math.max(0, html.scrollHeight - innerHeight);
  const pos = () => (lenis ? lenis.scroll : scrollY);

  function desenha() {
    const max = limite();
    barra.classList.toggle('is-nada', max < 2);
    if (max < 2) return;
    const trilho = barra.clientHeight;
    h = Math.max(40, trilho * (innerHeight / (max + innerHeight)));
    alca.style.height = `${h}px`;
    alca.style.transform = `translate3d(0, ${(trilho - h) * Math.min(1, Math.max(0, pos() / max))}px, 0)`;
  }
  // aparece mientras la página se desplaza y desaparece poco después de detenerse
  function acorda() {
    desenha();
    barra.classList.add('is-on');
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (!barra.classList.contains('is-arrasto')) barra.classList.remove('is-on');
    }, 900);
  }

  if (lenis) lenis.on('scroll', acorda);
  else addEventListener('scroll', acorda, { passive: true });
  addEventListener('resize', desenha);
  // la página cambia de altura (fuentes, fotos): redibuja en el cuadro siguiente, fuera del bucle del ResizeObserver (medir
  // dentro de él, con una foto llegando en el mismo cuadro, hace que Safari acuse "ResizeObserver loop" en la consola)
  let pedido = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(pedido);
    pedido = requestAnimationFrame(desenha);
  }).observe(document.body);
  desenha();

  // arrastrar: el camino del puntero se vuelve scroll en la proporción del riel
  let y0 = 0;
  let s0 = 0;
  alca.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    alca.setPointerCapture(e.pointerId);
    y0 = e.clientY;
    s0 = pos();
    barra.classList.add('is-arrasto', 'is-on');
  });
  alca.addEventListener('pointermove', (e) => {
    if (!barra.classList.contains('is-arrasto')) return;
    const y = s0 + ((e.clientY - y0) / Math.max(1, barra.clientHeight - h)) * limite();
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else scrollTo(0, y);
  });
  const solta = () => {
    barra.classList.remove('is-arrasto');
    acorda();
  };
  alca.addEventListener('pointerup', solta);
  alca.addEventListener('pointercancel', solta);
}
