// El horario de la semana: los seis días en letra gigante, de margen a margen, y las clases del día elegido en una lista de
// borde a borde (hora y estilo grandes; grupo, sala y profe pequeños). Cada línea lleva a la inscripción: en el hover
// se vuelve un bloque rojo con "Clase gratis". El selector de estilo filtra la lista; los días sin ese
// estilo se apagan y cada día muestra cuántas clases tiene de él. La onda de Modalidades y el "Ver en el horario" del panel
// llegan aquí ya filtrando. Abre en el día de hoy (el domingo abre el lunes).
import { GRADE, DIAS, MODALIDADES, nomeModalidade, wa } from '../dados.js';
import { criaEscolha } from './escolha.js';

const SETA = '<svg class="seta" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M8.5 3l5 5-5 5" stroke="currentColor" stroke-width="1.7" fill="none"/></svg>';

export function iniciaGrade({ reduzido = false } = {}) {
  const secao = document.querySelector('.grade');
  const diasEl = secao.querySelector('.grade__dias');
  const lista = secao.querySelector('.grade__lista');
  const qual = secao.querySelector('.grade__qual');
  const aviso = secao.querySelector('.grade__aviso');
  const select = secao.querySelector('.grade__mod');

  const comAula = MODALIDADES.filter((m) => GRADE.some((a) => a.modalidade === m.id));
  select.innerHTML = [{ id: 'todas', nome: 'Todos los estilos' }, ...comAula]
    .map((m) => `<option value="${m.id}">${m.nome}</option>`).join('');
  const escolha = criaEscolha(select, () => escolhe(select.value));

  const abas = DIAS.map((d) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dia';
    b.id = `aba-${d.id}`;
    b.dataset.dia = d.id;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', 'grade-lista');
    b.innerHTML = `<span class="dia__nome">${d.curto}</span><span class="dia__n"></span>`;
    diasEl.append(b);
    return b;
  });
  lista.id = 'grade-lista';

  const hoje = new Date().getDay(); // 0 = domingo
  let dia = DIAS[hoje === 0 || hoje > DIAS.length ? 0 : hoje - 1].id;
  let mod = 'todas';

  const doDia = (d) => GRADE.filter((a) => a.dia === d && (mod === 'todas' || a.modalidade === mod));

  function pintaAbas() {
    for (const b of abas) {
      const n = doDia(b.dataset.dia).length;
      const vazio = n === 0;
      const sel = b.dataset.dia === dia;
      b.setAttribute('aria-selected', String(sel));
      b.tabIndex = sel ? 0 : -1;
      b.disabled = vazio;
      b.querySelector('.dia__n').textContent = vazio ? '' : n;
      const d = DIAS.find((x) => x.id === b.dataset.dia);
      b.setAttribute('aria-label', `${d.nome}, ${n} ${n === 1 ? 'clase' : 'clases'}`);
    }
  }

  function pintaLista(anima) {
    const aulas = doDia(dia);
    const d = DIAS.find((x) => x.id === dia);
    lista.setAttribute('aria-labelledby', `aba-${dia}`);
    lista.innerHTML = aulas.map((a) => {
      const nome = nomeModalidade(a.modalidade);
      const onde = [a.sala && `Sala ${a.sala}`, a.prof].filter(Boolean).join(' · ');
      const msg = `¡Hola! Quiero reservar un lugar en ${nome} ${a.turma} (${d.nome.toLowerCase()} ${a.hora} hs).`;
      return `<li><a class="aula" href="${wa(msg)}" target="_blank" rel="noopener" aria-label="${nome}, ${d.nome} a las ${a.hora}, ${a.turma}. Reservar por WhatsApp">`
        + `<span class="aula__hora">${a.hora}</span><span class="aula__mod">${nome}</span>`
        + `<span class="aula__turma">${a.turma}</span><span class="aula__onde">${onde}</span>`
        + `<span class="aula__cta">Reservar${SETA}</span></a></li>`;
    }).join('');
    const n = aulas.length;
    const de = mod === 'todas' ? '' : ` de ${nomeModalidade(mod)}`;
    qual.textContent = `${d.nome} · ${n} ${n === 1 ? 'clase' : 'clases'}${de}`;
    aviso.textContent = `${d.nome}: ${n} ${n === 1 ? 'clase' : 'clases'}${de}.`;
    // las líneas nuevas suben en escalera corta (solo al cambiar de día o de estilo; la primera pintura queda quieta)
    if (anima && !reduzido) {
      [...lista.children].forEach((li, i) => li.animate(
        [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
        { duration: 520, delay: i * 35, easing: 'cubic-bezier(0.2, 0.7, 0.1, 1)', fill: 'backwards' },
      ));
    }
  }

  function vaiParaDia(id, foca = false) {
    if (id === dia) return;
    dia = id;
    pintaAbas();
    pintaLista(true);
    if (foca) abas.find((b) => b.dataset.dia === id)?.focus();
  }

  function escolhe(id) {
    if (id !== 'todas' && !comAula.some((m) => m.id === id)) id = 'todas';
    mod = id;
    escolha.define(id);
    // el día elegido sin ese estilo: va al primer día que lo tiene
    if (!doDia(dia).length) dia = DIAS.find((d) => doDia(d.id).length)?.id ?? dia;
    pintaAbas();
    pintaLista(true);
  }

  diasEl.addEventListener('click', (e) => {
    const b = e.target.closest('.dia');
    if (b && !b.disabled) vaiParaDia(b.dataset.dia);
  });
  // flechas entre las pestañas (las vacías quedan fuera)
  diasEl.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const livres = abas.filter((b) => !b.disabled);
    const i = livres.findIndex((b) => b.dataset.dia === dia);
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? livres.length - 1
      : (i + (e.key === 'ArrowRight' ? 1 : -1) + livres.length) % livres.length;
    vaiParaDia(livres[j].dataset.dia, true);
  });

  // las seis palabras ocupan el ancho exacto del centro: mide a 100 px y escala (el número de clases tiene tamaño fijo)
  function ajustaDias() {
    diasEl.style.fontSize = '100px';
    const largura = diasEl.clientWidth;
    let nomes = 0, numeros = 0;
    for (const b of abas) {
      nomes += b.querySelector('.dia__nome').getBoundingClientRect().width;
      numeros += b.querySelector('.dia__n').getBoundingClientRect().width + 4;
    }
    diasEl.style.fontSize = `${Math.floor(((largura * 0.95 - numeros) / Math.max(1, nomes)) * 100)}px`;
  }

  pintaAbas();
  pintaLista(false);
  ajustaDias();
  addEventListener('resize', ajustaDias);
  document.fonts?.ready.then(ajustaDias);

  return { escolhe, secao, get atual() { return mod; } };
}
