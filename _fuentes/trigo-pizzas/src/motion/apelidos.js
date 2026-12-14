// "Llámalo como quieras": mientras la sección cruza la pantalla, las cuatro calcomanías se alejan del título (cada una
// hacia un lado, girando un poco) y Capiá cruza la pantalla en motoneta, de izquierda a derecha, con un saltito a la mitad.
import { naRolagem, limita, suave, reduzido } from './rolagem.js';

// desplazamiento (px) y giro (grados) de cada calcomanía al final del recorrido; a mitad de la pantalla todas están en su lugar
const FORCAS = [
  [33, -43, 9],
  [-32, 44, -10],
  [24, 45, 9],
  [-28, -37, -7],
];

// la motoneta: de dónde sale y a dónde llega (vw), la altura del saltito (px), el giro del inicio al final (grados) y en qué
// tramo del paso de la sección avanza (empieza al 5% y dura 90%)
const VOO = { de: -106, ate: 106, pulo: 52, puloNoCelular: 27, giroDe: 6.2, giroAte: -4.8, comeca: 0.05, dura: 0.9 };

// en el celular todo avanza un poco menos
const NO_CELULAR = 0.72;

export function iniciaApelidos() {
  const secao = document.querySelector('[data-apelidos]');
  if (!secao || reduzido) return;
  const adesivos = [...secao.querySelectorAll('[data-apelido]')];
  const voo = secao.querySelector('[data-voo]');
  const celular = matchMedia('(max-width: 575.98px)');

  naRolagem((altura) => {
    const caixa = secao.getBoundingClientRect();
    if (caixa.bottom < -240 || caixa.top > altura + 240) return;
    const progresso = limita((altura - caixa.top) / (altura + caixa.height));
    const centrado = (suave(progresso) - 0.5) * 2;
    const forca = celular.matches ? NO_CELULAR : 1;

    adesivos.forEach((el, i) => {
      const [x, y, giro] = FORCAS[i % FORCAS.length];
      el.style.setProperty('--ax', `${(x * centrado * forca).toFixed(2)}px`);
      el.style.setProperty('--ay', `${(y * centrado * forca).toFixed(2)}px`);
      el.style.setProperty('--ar', `${(giro * centrado * forca).toFixed(2)}deg`);
    });

    if (voo) {
      const v = limita((progresso - VOO.comeca) / VOO.dura);
      const pulo = celular.matches ? VOO.puloNoCelular : VOO.pulo;
      voo.style.setProperty('--voo-x', `${(VOO.de + v * (VOO.ate - VOO.de)).toFixed(2)}vw`);
      voo.style.setProperty('--voo-y', `${(-pulo * Math.sin(v * Math.PI)).toFixed(2)}px`);
      voo.style.setProperty('--voo-r', `${(VOO.giroDe + v * (VOO.giroAte - VOO.giroDe)).toFixed(2)}deg`);
    }
  });
}
