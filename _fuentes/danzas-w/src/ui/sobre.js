// Nosotros: el manifiesto sube con el scroll común y pasa por el hombre, fijo en el centro de la pantalla. Cada letra cerca de la silueta
// sale soplada hacia afuera del cuerpo (más de lado que hacia arriba), gira, se encoge y se apaga; cuando él pasa, vuelve a su
// lugar con un resorte flojo, que rebota un poco: las letras se abren paso y se cierran detrás de él. La silueta son puntos del propio modelo
// proyectados en la pantalla en cada cuadro (main.js). Movimiento reducido: las letras quedan quietas.
const K = 150; // resorte de vuelta
const C = 11; // amortiguación (subamortiguada: se pasa un poco de su lugar)

export function iniciaSobre({ reduzido }) {
  const secao = document.querySelector('.sobre');
  const texto = secao.querySelector('.sobre__manifesto');
  const letras = [];

  // cambia cada nodo de texto por palabras (que no se cortan) hechas de letras, manteniendo el <em> y el punto alrededor
  const quebra = (no) => {
    for (const filho of [...no.childNodes]) {
      if (filho.nodeType !== 3) { quebra(filho); continue; }
      const frag = document.createDocumentFragment();
      for (const parte of filho.textContent.split(/(\s+)/)) {
        if (!parte) continue;
        if (/^\s+$/.test(parte)) { frag.append(' '); continue; }
        const p = document.createElement('span');
        p.className = 'p';
        for (const ch of parte) {
          const l = document.createElement('span');
          l.className = 'l';
          l.textContent = ch;
          p.append(l);
          letras.push({ el: l, x: 0, y: 0, dx: 0, dy: 0, vx: 0, vy: 0, o: 1, mexendo: false });
        }
        frag.append(p);
      }
      filho.replaceWith(frag);
    }
  };
  // la lectura queda con el texto completo; la pantalla, con las letras sueltas
  for (const el of [secao.querySelector('.sobre__rotulo'), texto]) {
    const leitor = document.createElement('span');
    leitor.className = 'so-leitor';
    leitor.textContent = el.textContent.trim();
    const visivel = document.createElement('span');
    visivel.setAttribute('aria-hidden', 'true');
    visivel.className = 'sobre__letras';
    visivel.innerHTML = el.innerHTML;
    el.replaceChildren(leitor, visivel);
    quebra(visivel);
  }

  let alturaLetra = 80;
  // el centro de cada letra, relativo al tope de la sección (sin el desplazamiento del resorte)
  function mede() {
    const s = secao.getBoundingClientRect();
    for (const l of letras) l.el.style.transform = l.el.style.opacity = '';
    for (const l of letras) {
      const r = l.el.getBoundingClientRect();
      l.x = r.left + r.width / 2;
      l.y = r.top + r.height / 2 - s.top;
      l.dx = l.dy = l.vx = l.vy = 0;
      l.o = 1;
      l.mexendo = false;
    }
    alturaLetra = parseFloat(getComputedStyle(texto).fontSize) || 80;
  }

  // topoTela: el tope de la sección en la pantalla (px); pontos: la silueta del hombre en px ({ x, y }), con su caja
  function atualiza(dt, { topoTela, pontos, caixa }) {
    if (reduzido) return;
    const raio = alturaLetra * 0.95;
    const raio2 = raio * raio;
    const n = Math.max(1, Math.ceil(dt * 240));
    const h = dt / n;
    const kOp = 1 - Math.exp(-dt * 16); // desaparece rápido
    const kVolta = 1 - Math.exp(-dt * 5); // y vuelve despacio, después de que él pasa
    for (const l of letras) {
      const ly = topoTela + l.y;
      // el objetivo: fuera del cuerpo. Solo las letras a la altura y al ancho de la silueta buscan el punto más cercano
      let ax = 0, ay = 0, ao = 1;
      if (pontos && ly > caixa.y0 - raio && ly < caixa.y1 + raio && l.x > caixa.x0 - raio && l.x < caixa.x1 + raio) {
        let melhor = raio2, px = 0, py = 0;
        for (const p of pontos) {
          const ex = l.x - p.x, ey = ly - p.y;
          const d2 = ex * ex + ey * ey;
          if (d2 < melhor) { melhor = d2; px = ex; py = ey; }
        }
        if (melhor < raio2) {
          // q: qué tan cerca del cuerpo (0 en el borde del radio, 1 encima de él). La letra sale soplada hacia afuera del eje del
          // cuerpo y se apaga; encima del cuerpo, desaparece
          const d = Math.sqrt(melhor) || 1;
          const q = 1 - d / raio;
          const lado = Math.sign(l.x - caixa.meio) || 1;
          ax = lado * q * alturaLetra * 1.1 + (px / d) * q * alturaLetra * 0.3;
          ay = (py / d) * q * alturaLetra * 0.5;
          ao = Math.max(0, 1 - q * 2.2);
        }
      }
      if (!l.mexendo && !ax && !ay) continue;
      for (let i = 0; i < n; i++) {
        l.vx += (-K * (l.dx - ax) - C * l.vx) * h;
        l.vy += (-K * (l.dy - ay) - C * l.vy) * h;
        l.dx += l.vx * h;
        l.dy += l.vy * h;
      }
      l.o += (ao - l.o) * (ao < l.o ? kOp : kVolta);
      const parado = !ax && !ay && l.o > 0.995 && Math.abs(l.dx) < 0.05 && Math.abs(l.dy) < 0.05 && Math.abs(l.vx) < 0.5 && Math.abs(l.vy) < 0.5;
      if (parado) {
        l.dx = l.dy = l.vx = l.vy = 0;
        l.o = 1;
        l.mexendo = false;
        l.el.style.transform = '';
        l.el.style.opacity = '';
        continue;
      }
      l.mexendo = true;
      // gira un poco hacia el lado al que fue lanzada y se encoge mientras se apaga
      const giro = Math.max(-18, Math.min(18, l.dx * (16 / alturaLetra) + l.vx * 0.004));
      const esc = 0.6 + 0.4 * l.o;
      l.el.style.transform = `translate3d(${l.dx.toFixed(1)}px, ${l.dy.toFixed(1)}px, 0) rotate(${giro.toFixed(1)}deg) scale(${esc.toFixed(3)})`;
      l.el.style.opacity = l.o.toFixed(3);
    }
  }

  return { mede, atualiza, secao };
}
