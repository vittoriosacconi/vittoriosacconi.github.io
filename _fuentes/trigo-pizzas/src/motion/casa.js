// La casa: sellos y fotos entran atados al scroll. Cada uno empieza cuando su borde de arriba pasa del 97% de la altura
// de la pantalla y termina en el 58%: aparece (opacidad), sube con un ligero rebote y crece hasta el tamaño final. Un
// pequeño retraso por orden hace que la fila entre en cascada.
import { naRolagem, limita, suave, reduzido } from './rolagem.js';

// dónde empieza y termina la entrada (fracción de la altura de la pantalla) y cuánto se pasa antes de asentarse
const COMECA = 0.97;
const TERMINA = 0.58;
const PASSA = 1.42;
// cuántos px sube cada pieza, de qué tamaño nace y el retraso (en px de scroll) entre una y la siguiente
const SELOS = { sobe: 112, escala: 0.92, atraso: 30 };
const FOTOS = { sobe: 168, escala: 0.895, atraso: 20 };

const rebote = (p) => 1 + (PASSA + 1) * (p - 1) ** 3 + PASSA * (p - 1) ** 2;

// posición en el documento sin contar los transforms (el propio movimiento no puede alterar la cuenta)
const topoNoDocumento = (el) => {
  let topo = 0;
  for (let no = el; no; no = no.offsetParent) topo += no.offsetTop || 0;
  return topo;
};

function aplica(el, progresso, { sobe, escala }) {
  const movimento = rebote(progresso);
  el.style.setProperty('--vis', suave(progresso).toFixed(4));
  el.style.setProperty('--sobe', `${((1 - movimento) * sobe).toFixed(2)}px`);
  el.style.setProperty('--cresce', (escala + (1 - escala) * movimento).toFixed(4));
}

export function iniciaCasa() {
  const secao = document.querySelector('[data-casa]');
  if (!secao || reduzido) return;
  const selos = [...secao.querySelectorAll('[data-selo]')];
  const fotos = [...secao.querySelectorAll('[data-foto]')];

  naRolagem((altura) => {
    const caixa = secao.getBoundingClientRect();
    if (caixa.bottom < -320 || caixa.top > altura + 320) return;
    const comeca = altura * COMECA;
    const curso = comeca - altura * TERMINA;
    const rolado = window.scrollY;
    selos.forEach((el, i) => aplica(el, limita((comeca - (topoNoDocumento(el) - rolado) - i * SELOS.atraso) / curso), SELOS));
    fotos.forEach((el, i) => aplica(el, limita((comeca - (topoNoDocumento(el) - rolado) - i * FOTOS.atraso) / curso), FOTOS));
  });
}
