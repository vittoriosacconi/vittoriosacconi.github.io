// La franja de palabras: las dos líneas se deslizan a la izquierda conforme la sección cruza la pantalla (no es un
// letrero por tiempo: se detiene el scroll, se detienen las palabras).
import { naRolagem, limita, suave, reduzido } from './rolagem.js';

// desfase fijo de cada línea, en % del ancho de la pantalla
const BASES = [-13.4, 1.6];
// cuánto avanzan las líneas del inicio al final del paso, en vw (hacia cada lado del centro)
const ANDA = 14.5;
const ANDA_NO_CELULAR = 30;
const REPETICOES = 4;

export function iniciaFaixa() {
  const secao = document.querySelector('[data-faixa]');
  if (!secao) return;
  const trilhos = [...secao.querySelectorAll('[data-trilho-faixa]')];
  const celular = matchMedia('(max-width: 575.98px)');

  // cada riel empieza una repetición completa hacia atrás, para que nunca falte palabra en la punta izquierda
  const mede = () => trilhos.forEach((trilho, i) => {
    const periodo = trilho.scrollWidth / REPETICOES;
    trilho.style.setProperty('--base', `${((BASES[i % BASES.length] / 100) * secao.clientWidth - periodo).toFixed(1)}px`);
  });
  mede();
  new ResizeObserver(mede).observe(secao);
  document.fonts?.ready.then(mede);
  if (reduzido) return;

  naRolagem((altura) => {
    const caixa = secao.getBoundingClientRect();
    if (caixa.bottom < -120 || caixa.top > altura + 120) return;
    const progresso = limita((altura - caixa.top) / (altura + caixa.height));
    const centrado = (suave(progresso) - 0.5) * 2;
    const distancia = celular.matches ? ANDA_NO_CELULAR : ANDA;
    for (const trilho of trilhos) trilho.style.setProperty('--anda', `${(-centrado * distancia).toFixed(2)}vw`);
  });
}
