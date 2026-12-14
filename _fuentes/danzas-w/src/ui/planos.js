// Los planes: tres columnas a partir de PLANOS (src/dados.js), el más elegido en un bloque rojo lleno.
import { PLANOS, wa } from '../dados.js';

export function iniciaPlanos() {
  const ul = document.querySelector('.planos__lista');
  for (const p of PLANOS) {
    const li = document.createElement('li');
    li.className = `plano${p.destaque ? ' plano--destaque' : ''}`;
    li.innerHTML = `
      <div class="plano__cabeca">
        <h3 class="plano__nome">${p.nome}</h3>
        ${p.destaque ? `<span class="plano__selo">${p.destaque}</span>` : ''}
      </div>
      ${p.preco ? `<p class="plano__preco"><small>$</small><b>${p.preco}</b><span>/mes</span></p>` : '<p class="plano__preco"><b>Consultá</b></p>'}
      <p class="plano__nota">${p.nota}</p>
      <ul class="plano__itens">${p.itens.map((i) => `<li>${i}</li>`).join('')}</ul>
      <a class="botao${p.destaque ? '' : ' botao--linha'}" href="${wa(`¡Hola! Quiero consultar por los grupos de ${p.nome.toLowerCase()} en Danzas W.`)}" target="_blank" rel="noopener">Consultar por WhatsApp</a>`;
    ul.append(li);
  }
}
