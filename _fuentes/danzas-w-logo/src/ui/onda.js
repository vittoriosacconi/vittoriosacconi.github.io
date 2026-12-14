// La onda de Modalidades: los 16 nombres bajan despacio en dos columnas pegadas a los márgenes (una, en la de la izquierda, en el
// celular), detrás del hombre, balanceándose en una senoide espejada: en la línea del medio, encendida en blanco, los nombres tocan el
// margen; lejos de ella, entran hacia el hombre. Corre por tiempo; el scroll de la página solo da un impulso pasajero.
// Hacer clic en un nombre lleva al horario de la semana filtrado por él. Para que el loop cubra la pantalla, cada columna repite los nombres:
// las copias son solo dibujo (aria-hidden, fuera del Tab); los 16 originales son los botones de verdad.
import { MODALIDADES } from '../dados.js';

export function iniciaOnda({ reduzido, aoEscolher }) {
  const raiz = document.querySelector('.onda');
  // pantalla vertical (celular y tableta): una sola columna, en el margen izquierdo
  const emPe = matchMedia('(max-width: 760px), (max-width: 1100px) and (orientation: portrait)');
  let colunas = [];
  let L = 62;
  let alturaTela = innerHeight;
  let o = 0; // desplazamiento (px): crece, y los nombres bajan
  let embalo = 0;
  let alvo = null;

  function botao(m, copia) {
    const item = document.createElement('div');
    item.setAttribute('role', copia ? 'presentation' : 'listitem');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'onda__nome';
    b.textContent = m.nome;
    b.dataset.mod = m.id;
    if (copia) {
      item.setAttribute('aria-hidden', 'true');
      b.tabIndex = -1;
    }
    item.append(b);
    return item;
  }

  function monta() {
    raiz.replaceChildren();
    alturaTela = innerHeight;
    const uma = emPe.matches;
    const grupos = uma ? [MODALIDADES] : [MODALIDADES.filter((_, i) => i % 2 === 0), MODALIDADES.filter((_, i) => i % 2 === 1)];
    // la altura de la línea sale del CSS (mide un elemento de prueba)
    const prova = botao(MODALIDADES[0], true);
    prova.className = 'onda__item';
    raiz.append(prova);
    L = prova.offsetHeight || 62;
    prova.remove();
    colunas = grupos.map((nomes, c) => {
      const lado = uma ? 'meio' : c === 0 ? 'esq' : 'dir';
      const copias = Math.max(1, Math.ceil((alturaTela + 2 * L) / (nomes.length * L)));
      const itens = [];
      for (let k = 0; k < copias; k++) {
        for (const m of nomes) {
          const el = botao(m, k > 0);
          el.className = `onda__item onda__item--${lado}`;
          raiz.append(el);
          itens.push({ el, nome: el.firstChild, n: itens.length, acesa: false });
        }
      }
      return { itens, total: itens.length * L, lado: lado === 'dir' ? -1 : 1 };
    });
  }
  monta();
  let largura = innerWidth;
  addEventListener('resize', () => {
    // en el táctil, la barra del navegador no rearma la onda
    if (innerWidth === largura && Math.abs(innerHeight - alturaTela) < 120) return;
    largura = innerWidth;
    monta();
  });

  raiz.addEventListener('click', (e) => {
    const b = e.target.closest('.onda__nome');
    if (b) aoEscolher(b.dataset.mod);
  });
  // foco del teclado en un nombre: la onda corre hasta que queda en la línea del medio
  raiz.addEventListener('focusin', (e) => {
    const b = e.target.closest('.onda__nome');
    if (!b) return;
    for (const col of colunas) {
      const it = col.itens.find((x) => x.nome === b);
      if (!it) continue;
      const meio = alturaTela / 2 - L / 2 + L; // y + L (el bucle empieza una línea arriba de la pantalla)
      const atual = it.n * L + o;
      const desejado = meio + Math.round((atual - meio) / col.total) * col.total;
      alvo = o + (desejado - atual);
    }
  });
  raiz.addEventListener('focusout', () => { alvo = null; });

  return {
    empurra(dy) {
      if (reduzido || !dy) return;
      embalo = Math.max(-700, Math.min(700, embalo + dy * 1.4));
    },
    atualiza(dt, visivel) {
      if (!visivel) return;
      if (alvo !== null) {
        o += (alvo - o) * (1 - Math.exp(-dt * 6));
      } else if (!reduzido) {
        o += (22 + embalo) * dt;
      }
      embalo *= Math.exp(-dt * 2.5);
      // x va de 0 (en el margen, en la línea del medio) a 2A (hacia adentro), media onda arriba y abajo de ella
      const A = emPe.matches ? 16 : 44;
      const lambda = alturaTela * 0.7;
      const centro = alturaTela / 2;
      for (const col of colunas) {
        for (const it of col.itens) {
          const y = (((it.n * L + o) % col.total) + col.total) % col.total - L;
          const x = col.lado * A * (1 - Math.cos((2 * Math.PI * (y + L / 2 - centro)) / lambda));
          it.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          const acesa = Math.abs(y + L / 2 - centro) < L / 2;
          if (acesa !== it.acesa) {
            it.acesa = acesa;
            it.el.classList.toggle('acesa', acesa);
          }
        }
      }
    },
  };
}
