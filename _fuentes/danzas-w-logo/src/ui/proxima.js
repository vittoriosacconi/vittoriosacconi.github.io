// "Próxima clase" en la barra superior: la próxima clase del horario a partir de ahora (hoy, mañana o el día de la semana)
import { GRADE, DIAS, nomeModalidade } from '../dados.js';

const ORDEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];

export function proximaTurma(agora = new Date()) {
  const hoje = agora.getDay();
  const minutos = agora.getHours() * 60 + agora.getMinutes();
  for (let d = 0; d < 7; d++) {
    const dia = ORDEM[(hoje + d) % 7];
    const aulas = GRADE.filter((a) => a.dia === dia)
      .map((a) => ({ ...a, min: Number(a.hora.slice(0, 2)) * 60 + Number(a.hora.slice(3)) }))
      .filter((a) => d > 0 || a.min > minutos)
      .sort((a, b) => a.min - b.min);
    if (aulas.length) {
      const a = aulas[0];
      const quando = d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : DIAS.find((x) => x.id === dia).curto;
      return `${quando} · ${a.hora} · ${nomeModalidade(a.modalidade)}`;
    }
  }
  return '';
}

export function iniciaProxima() {
  const el = document.querySelector('[data-proxima]');
  if (!el) return;
  const atualiza = () => { el.textContent = proximaTurma(); };
  atualiza();
  setInterval(atualiza, 30000);
}
