// El menú del celular (y de la tableta): abre por encima de todo, con las seis secciones grandes
export function iniciaMenu() {
  const botao = document.querySelector('.topo__menu');
  const menu = document.getElementById('menu');
  const texto = botao.querySelector('.topo__menu-texto');
  const html = document.documentElement;
  let aberto = false;
  function poe(sim) {
    aberto = sim;
    botao.setAttribute('aria-expanded', String(sim));
    texto.textContent = sim ? 'Cerrar' : 'Menú';
    html.classList.toggle('menu-aberto', sim);
    if (sim) {
      menu.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('aberto')));
      menu.querySelector('a')?.focus({ preventScroll: true });
    } else {
      menu.classList.remove('aberto');
      setTimeout(() => { if (!aberto) menu.hidden = true; }, 260);
    }
  }
  botao.addEventListener('click', () => poe(!aberto));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) poe(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && aberto) { poe(false); botao.focus(); } });
  return { fecha: () => poe(false) };
}
