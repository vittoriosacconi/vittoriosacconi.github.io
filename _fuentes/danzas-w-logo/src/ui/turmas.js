// El texto del hero: los festivales que se turnan a la izquierda ("Ya bailamos en", cada uno en un estilo), los filtros a la
// derecha y la lista oculta de las tarjetas (el teclado pasa por ella; el anillo gira hasta la tarjeta en foco).
import { FESTIVAIS, CATEGORIAS } from '../dados.js';

export function iniciaTurmasUI({ cartoes, orbita, abre, reduzido }) {
  // festivales: tres a la vez, cambiando uno por vez
  const ul = document.querySelector('.festivais__lista');
  const N = Math.min(3, FESTIVAIS.length);
  const slots = FESTIVAIS.slice(0, N).map(() => {
    const li = document.createElement('li');
    const s = document.createElement('span');
    li.append(s);
    ul.append(li);
    return s;
  });
  const poe = (s, f) => {
    s.className = `festival festival--${f.tipo}`;
    s.textContent = f.nome;
  };
  slots.forEach((s, i) => poe(s, FESTIVAIS[i]));
  if (!reduzido && FESTIVAIS.length > N) {
    let prox = N;
    let k = 0;
    setInterval(() => {
      if (document.hidden || ul.getBoundingClientRect().bottom < 0) return;
      const s = slots[k % N];
      const f = FESTIVAIS[prox % FESTIVAIS.length];
      s.classList.add('sai');
      setTimeout(() => {
        poe(s, f);
        s.classList.add('entra');
        requestAnimationFrame(() => requestAnimationFrame(() => s.classList.remove('entra')));
      }, 480);
      prox++;
      k++;
    }, 2200);
  }

  // filtros por categoría, con el conteo
  const filtros = document.querySelector('.filtros__lista');
  const conta = (id) => (id === 'todas' ? cartoes.length : cartoes.filter((c) => c.dado.categoria === id).length);
  const botoes = CATEGORIAS.filter((c) => conta(c.id) > 0).map((c) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'filtro';
    b.dataset.filtro = c.id;
    b.setAttribute('aria-pressed', c.id === 'todas' ? 'true' : 'false');
    b.innerHTML = `${c.nome}<sup>${conta(c.id)}</sup>`;
    li.append(b);
    filtros.append(li);
    return b;
  });
  const escondida = document.querySelector('.cartoes-lista');
  function filtra(id) {
    for (const b of botoes) b.setAttribute('aria-pressed', b.dataset.filtro === id ? 'true' : 'false');
    orbita.filtra(id);
    for (const li of escondida.children) li.hidden = !(id === 'todas' || li.dataset.categoria === id);
  }
  filtros.addEventListener('click', (e) => {
    const b = e.target.closest('.filtro');
    if (b) filtra(b.dataset.filtro);
  });

  // lista oculta: un botón por tarjeta (lector de pantalla y teclado)
  cartoes.forEach((c, i) => {
    const li = document.createElement('li');
    li.dataset.categoria = c.dado.categoria;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'so-leitor';
    b.textContent = `${c.dado.titulo}: ${c.dado.subtitulo}`;
    b.addEventListener('focus', () => orbita.foca(i));
    b.addEventListener('blur', () => orbita.foca(null));
    b.addEventListener('click', () => abre(c.dado, b));
    li.append(b);
    escondida.append(li);
  });
  return { filtra };
}
