// El scroll de la página. En la rueda del mouse Lenis suaviza, con un freno: el objetivo nunca queda más de FOLGA pantallas
// por delante de donde está la página, lo que da un tope de ~2 pantallas por segundo (un gesto fuerte no atraviesa una escena
// fija sin tocarla). En el táctil el scroll es el nativo del dispositivo (ningún scrollTo durante el gesto), y con movimiento
// reducido no hay Lenis. Los enlaces de ancla se desplazan hasta la sección en vez de saltar.
import Lenis from 'lenis';

const FOLGA = 0.48;
const desacelera = (t) => 1 - Math.pow(1 - t, 4);

export function criaRolagem({ reduzido }) {
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const lenis = !reduzido && mouse
    ? new Lenis({ lerp: 0.068, smoothWheel: true, syncTouch: false, autoRaf: false })
    : null;

  if (lenis) {
    lenis.options.virtualScroll = (data) => {
      // en el táctil, nada cambia (cancelar el touchend mataría el clic de todos los botones)
      if (data.event.type.includes('touch')) return true;
      const { deltaY, event } = data;
      if (event.ctrlKey || !deltaY) return true;
      const alvo = lenis.targetScroll;
      const dir = Math.sign(deltaY);
      const lim = lenis.animatedScroll + dir * FOLGA * innerHeight;
      const novo = dir > 0 ? Math.max(alvo, Math.min(alvo + deltaY, lim)) : Math.min(alvo, Math.max(alvo + deltaY, lim));
      data.deltaY = novo - alvo;
      if (Math.abs(data.deltaY) < 0.5) {
        if (event.cancelable) event.preventDefault();
        return false;
      }
      return true;
    };
  }

  const pos = () => (lenis ? lenis.scroll : scrollY);
  const limite = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);

  // destino de un elemento: su tope (el inicio de la escena fija); el último va al final de la página
  function destino(el) {
    if (el.id === 'turmas') return 0;
    const y = el.getBoundingClientRect().top + pos();
    return Math.min(y, limite());
  }

  function vai(alvo, { imediato = false } = {}) {
    const y = typeof alvo === 'number' ? alvo : destino(alvo);
    if (lenis) {
      lenis.scrollTo(y, imediato ? { immediate: true, force: true } : { duration: 1.5, easing: desacelera, force: true });
    } else if (reduzido || imediato) {
      scrollTo(0, y);
    } else {
      scrollTo({ top: y, behavior: 'smooth' });
    }
  }

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = link.getAttribute('href').slice(1);
    const alvo = id && document.getElementById(id);
    if (!alvo) return;
    e.preventDefault();
    vai(alvo);
    history.replaceState(null, '', `#${id}`);
    // el foco del teclado acompaña, sin desplazar de nuevo
    if (alvo.id !== 'conteudo') {
      if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1');
      alvo.focus({ preventScroll: true });
    }
  });

  return {
    lenis,
    pos,
    vai,
    para(sim) { if (lenis) (sim ? lenis.stop() : lenis.start()); },
    raf(t) { lenis?.raf(t); },
  };
}
