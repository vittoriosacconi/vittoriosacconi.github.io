// Selector propio en lugar del <select> (la lista del sistema no conversa con la página). El <select> del HTML sigue siendo
// la fuente de verdad; encima de él entran un botón con el texto elegido y una tarjeta con las opciones, en el <body> (queda
// encima de la hoja y de la barra superior). Patrón de cuadro de selección accesible: el foco queda en el botón; flechas, Home y End recorren
// las opciones, Enter o espacio eligen, Esc cierra, una letra salta a la opción.
let serie = 0;

export function criaEscolha(select, aoMudar) {
  const rotulo = select.closest('label');
  const nome = select.getAttribute('aria-label') || select.name;
  const id = `escolha-${++serie}`;

  const caixa = document.createElement('span');
  caixa.className = 'escolha-caixa';
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'escolha';
  botao.setAttribute('role', 'combobox');
  botao.setAttribute('aria-haspopup', 'listbox');
  botao.setAttribute('aria-expanded', 'false');
  botao.setAttribute('aria-controls', id);
  botao.setAttribute('aria-label', nome);
  botao.innerHTML = '<span class="escolha__txt"></span><svg class="escolha__seta" viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5 6 6l4.5-4.5"/></svg>';
  const txt = botao.firstChild;

  // la tarjeta de las opciones vive en el <body>: así queda encima de todo (incluso de los objetos que vuelven al final de la página)
  const lista = document.createElement('ul');
  lista.className = 'escolha__lista';
  lista.id = id;
  lista.setAttribute('role', 'listbox');
  lista.setAttribute('aria-label', nome);
  lista.dataset.lenisPrevent = ''; // la rueda desplaza la lista, no la página
  const ops = [...select.options].map((o, i) => {
    const li = document.createElement('li');
    li.className = 'escolha__op';
    li.id = `${id}-${i}`;
    li.setAttribute('role', 'option');
    li.textContent = o.text;
    lista.append(li);
    return li;
  });

  (rotulo || select).replaceWith(caixa);
  select.hidden = true;
  caixa.append(select, botao);
  document.body.append(lista);

  let aberta = false, ativa = 0;
  function pinta() {
    txt.textContent = select.options[select.selectedIndex]?.text ?? '';
    ops.forEach((li, i) => li.setAttribute('aria-selected', String(i === select.selectedIndex)));
  }
  function marca(i) {
    ativa = (i + ops.length) % ops.length;
    ops.forEach((li, k) => li.classList.toggle('is-ativa', k === ativa));
    botao.setAttribute('aria-activedescendant', ops[ativa].id);
  }
  // debajo del botón, en su centro; hacia arriba si no cabe abajo; sin salirse por los lados de la pantalla
  function posiciona() {
    const rb = botao.getBoundingClientRect();
    const w = lista.offsetWidth, h = lista.offsetHeight;
    const acima = rb.bottom + 14 + h > innerHeight - 8 && rb.top - 14 - h > 70;
    const x = Math.max(10, Math.min(innerWidth - w - 10, rb.left + rb.width / 2 - w / 2));
    const y = acima ? rb.top - 14 - h : rb.bottom + 14;
    lista.classList.toggle('is-acima', acima);
    lista.style.left = `${Math.round(x + scrollX)}px`;
    lista.style.top = `${Math.round(y + scrollY)}px`;
    // la tarjeta nace del centro del botón
    lista.style.transformOrigin = `${Math.round(rb.left + rb.width / 2 - x)}px ${acima ? '100%' : '0'}`;
  }
  function abre() {
    if (aberta) return;
    aberta = true;
    botao.focus({ preventScroll: true }); // Safari no enfoca el botón al hacer clic, y es el botón el que escucha el teclado
    marca(select.selectedIndex);
    posiciona();
    lista.classList.add('is-aberta');
    caixa.classList.add('is-aberta');
    botao.setAttribute('aria-expanded', 'true');
  }
  function fecha() {
    if (!aberta) return;
    aberta = false;
    lista.classList.remove('is-aberta');
    caixa.classList.remove('is-aberta');
    botao.setAttribute('aria-expanded', 'false');
    botao.removeAttribute('aria-activedescendant');
  }
  function escolhe(i) {
    if (i !== select.selectedIndex) {
      select.selectedIndex = i;
      pinta();
      // el texto nuevo entra subiendo
      txt.animate([{ transform: 'translateY(0.35em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(0.2, 0.7, 0.1, 1)' });
      aoMudar?.(select);
    }
    fecha();
  }

  botao.addEventListener('click', () => (aberta ? fecha() : abre()));
  lista.addEventListener('pointermove', (ev) => {
    const li = ev.target.closest('.escolha__op');
    if (li) marca(ops.indexOf(li));
  });
  // con el mouse, el foco sigue en el botón. En el táctil no se puede retener el foco sin perder el clic: el botón pierde el
  // foco cuando el dedo toca la lista, así que el cierre por pérdida de foco espera a que el dedo salga (naLista)
  let naLista = false;
  lista.addEventListener('pointerdown', (ev) => {
    naLista = true;
    if (ev.pointerType === 'mouse') ev.preventDefault();
  });
  addEventListener('pointerup', () => setTimeout(() => { naLista = false; }, 60));
  addEventListener('pointercancel', () => { naLista = false; });
  lista.addEventListener('click', (ev) => {
    const li = ev.target.closest('.escolha__op');
    if (!li) return;
    escolhe(ops.indexOf(li));
    botao.focus({ preventScroll: true });
  });

  let digitado = '', relogio = 0;
  botao.addEventListener('keydown', (ev) => {
    const k = ev.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      ev.preventDefault();
      if (!aberta) abre(); else marca(ativa + (k === 'ArrowDown' ? 1 : -1));
    } else if ((k === 'Home' || k === 'End') && aberta) {
      ev.preventDefault();
      marca(k === 'Home' ? 0 : ops.length - 1);
    } else if (k === 'Enter' || k === ' ') {
      ev.preventDefault();
      if (aberta) escolhe(ativa); else abre();
    } else if (k === 'Escape' && aberta) {
      ev.preventDefault();
      fecha();
    } else if (k === 'Tab') {
      fecha();
    } else if (k.length === 1 && /\S/.test(k) && !ev.metaKey && !ev.ctrlKey) {
      // una letra: la opción que empieza con ella (sin contar el "un", "una" del principio)
      digitado += k.toLowerCase();
      clearTimeout(relogio);
      relogio = setTimeout(() => { digitado = ''; }, 600);
      const i = [...select.options].findIndex((o) => o.text.toLowerCase().startsWith(digitado));
      if (i >= 0) { if (aberta) marca(i); else escolhe(i); }
    }
  });
  botao.addEventListener('blur', () => { if (!naLista) fecha(); });
  document.addEventListener('pointerdown', (ev) => {
    if (aberta && !caixa.contains(ev.target) && !lista.contains(ev.target)) fecha();
  });
  addEventListener('resize', () => { if (aberta) posiciona(); });
  select.addEventListener('change', pinta);
  pinta();

  return {
    /** elige la opción con este valor, sin abrir nada */
    define(valor) {
      const i = [...select.options].findIndex((o) => o.value === valor);
      if (i < 0) return;
      select.selectedIndex = i;
      pinta();
    },
  };
}
