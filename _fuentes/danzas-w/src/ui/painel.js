// El panel de un grupo (o evento): <dialog> nativo, con Esc, clic fuera y foco atrapado de regalo. "Ver en el horario"
// cierra el panel y lleva al horario de la semana ya filtrado por el estilo.
import { GRADE, DIAS, CATEGORIAS, ESCOLA, wa, nomeModalidade } from '../dados.js';

const dialog = document.querySelector('.painel');
const img = dialog.querySelector('.painel__img');
const cat = dialog.querySelector('.painel__cat');
const titulo = dialog.querySelector('.painel__titulo');
const sub = dialog.querySelector('.painel__sub');
const corpo = dialog.querySelector('.painel__corpo');
const horarios = dialog.querySelector('.painel__horarios');
const lista = dialog.querySelector('.painel__lista');
const cta = dialog.querySelector('.painel__acoes .botao:not(.botao--linha)');
const verGrade = dialog.querySelector('.painel__grade');
const fechar = dialog.querySelector('.painel__fechar');

export function iniciaPainel({ aoAbrir, aoFechar, aoVerGrade }) {
  let atual = null;
  let origem = null;

  function abre(dado, imagem, de = document.activeElement) {
    atual = dado;
    origem = de;
    img.src = imagem.src;
    img.width = imagem.largura;
    img.height = imagem.altura;
    img.alt = imagem.alt ?? '';
    cat.textContent = CATEGORIAS.find((c) => c.id === dado.categoria)?.nome ?? '';
    titulo.textContent = dado.titulo;
    sub.textContent = dado.subtitulo;
    corpo.textContent = dado.texto;
    const aulas = dado.modalidade ? GRADE.filter((a) => a.modalidade === dado.modalidade) : [];
    horarios.hidden = !aulas.length;
    verGrade.hidden = !aulas.length;
    lista.replaceChildren(...aulas.map((a) => {
      const li = document.createElement('li');
      const dia = DIAS.find((d) => d.id === a.dia).curto;
      li.innerHTML = `<b>${dia}&nbsp;·&nbsp;${a.hora}</b><span>${a.turma}</span>${a.sala || a.prof ? `<span>${[a.sala && `Sala ${a.sala}`, a.prof].filter(Boolean).join(' · ')}</span>` : ''}`;
      return li;
    }));
    cta.textContent = dado.categoria === 'aulas' ? 'Reservar por WhatsApp' : 'Escribir por WhatsApp';
    cta.href = dado.modalidade ? wa(`¡Hola! Quiero reservar un lugar en ${nomeModalidade(dado.modalidade)} en Danzas W.`) : ESCOLA.whatsapp.link;
    dialog.querySelector('.painel__texto').scrollTop = 0;
    dialog.showModal();
    aoAbrir?.(dado);
  }

  function fecha() { if (dialog.open) dialog.close(); }

  dialog.addEventListener('close', () => {
    aoFechar?.(atual);
    if (origem && document.contains(origem) && origem !== document.body) origem.focus({ preventScroll: true });
  });
  // clic en el fondo oscuro (fuera de la caja) cierra
  dialog.addEventListener('click', (e) => { if (e.target === dialog) fecha(); });
  fechar.addEventListener('click', fecha);
  verGrade.addEventListener('click', () => {
    const m = atual?.modalidade;
    origem = null;
    fecha();
    if (m) aoVerGrade?.(m);
  });

  return { abre, fecha, get aberto() { return dialog.open; } };
}
