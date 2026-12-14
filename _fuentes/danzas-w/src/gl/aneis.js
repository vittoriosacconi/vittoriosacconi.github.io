// Inscripción: anillos de cromo (la marca en 3D) flotando alrededor del hombre. El cursor empuja los anillos, que vuelven con
// resorte. Con la "Gravedad" encendida, caen, rebotan en el pie de página y se quedan ahí hasta apagarla; apagada, vuelven a subir.
// El grupo se mueve con el cuadro de la inscripción (sube junto con él cuando sale la hoja de los planes).
import * as THREE from 'three';

// [x, y, z, escala]: x en fracción del ancho de la pantalla (desde el centro), y en fracción del espacio del hombre (0 = justo debajo
// del llamado, 1 = encima del pie de página o de los contactos), z y escala en el mundo. Los lugares quedan fuera del llamado, de los
// contactos y del pie de página en cualquier pantalla (main.js mide el espacio y llama a mede()).
const CASAS = [
  [-0.36, 0.03, 0.3, 0.42],
  [0.369, 0.06, -0.35, 0.34],
  [-0.39, 0.756, -0.6, 0.32],
  [0.25, 0.726, 0.55, 0.44],
  [-0.235, -0.088, -0.9, 0.24],
  [-0.15, 0.824, 0.8, 0.28],
  [0.41, 0.824, -1.2, 0.34],
];
// pantalla vertical (celular, tableta): cinco anillos más pequeños, a los lados del hombre (en la tableta, fuera de la altura de los contactos)
const CASAS_EM_PE = [
  [-0.36, 0.24, 0.3, 0.2],
  [0.377, 0.62, -0.4, 0.18],
  [-0.33, 0.8, 0.5, 0.17],
  [0.35, 0.88, 0.2, 0.2],
  [0.356, 0.1, -0.6, 0.13],
];

export function criaAneis({ palco, celular, reduzido, rodape, contatos }) {
  const grupo = new THREE.Group();
  palco.cena.add(grupo);

  const cromo = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 1,
    roughness: 0.12,
    envMapIntensity: 1.1,
    iridescence: 0.5,
    iridescenceIOR: 1.32,
  });
  cromo.iridescenceThicknessMinimum = 180;
  cromo.iridescenceThicknessMaximum = 520;
  // el anillo de la marca: un toro con el lado de abajo más grueso (achatado como una pelota que rebotó)
  const geo = new THREE.TorusGeometry(0.5, 0.13, 32, 120);
  {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      p.setY(i, y * 0.72 - 0.04 * Math.max(0, -y) * 2);
    }
    geo.computeVertexNormals();
  }

  const emPe = celular || innerWidth < innerHeight;
  const aneis = (emPe ? CASAS_EM_PE : CASAS).map(([fx, fv, z, s], i) => {
    const m = new THREE.Mesh(geo, cromo);
    m.scale.setScalar(s);
    m.rotation.set(0.9 + i * 0.7, i * 1.3, 0.4 * i);
    grupo.add(m);
    const giro = new THREE.Vector3((i % 2 ? 1 : -1) * (0.18 + 0.05 * i), 0.22 + 0.04 * i, i % 3 ? 0.1 : -0.14);
    return { m, s, escala: s, fx, fv, casa: new THREE.Vector3(0, 0, z), p: null, v: new THREE.Vector3(), giro, giro0: giro.clone(), fase: i * 1.7 };
  });

  let gravidade = false;
  let ancora = 0;
  const tmp = new THREE.Vector3();
  const tan = () => Math.tan(THREE.MathUtils.degToRad(palco.camera.fov / 2));

  // el piso: la línea de arriba del pie de página; en la pantalla vertical, los contactos quedan apilados justo encima, así que el piso es el
  // tope de los contactos (los anillos se detienen debajo del hombre, sin cubrir el correo)
  const contatosEmPe = matchMedia('(max-width: 760px), (max-width: 1100px) and (orientation: portrait)');
  let pePx = innerHeight - 64;
  function medePe() {
    const el = contatosEmPe.matches ? contatos : rodape;
    const r = el.getBoundingClientRect();
    const q = el.closest('.quadro').getBoundingClientRect();
    pePx = r.top - q.top;
  }
  // el piso en coordenadas del grupo: la línea del pie en la profundidad del anillo, menos la altura del grupo con la inscripción
  // fija (el grupo y el pie se mueven juntos); el anillo se apoya casi con el radio completo, para no cubrir el texto del pie
  let ancoraPresa = 0;
  function limites(a) {
    const prof = palco.mundo.distancia - a.p.z;
    const meiaAltura = prof * tan();
    const meiaLargura = meiaAltura * palco.camera.aspect;
    const r = a.escala * 0.63;
    const frac = 1 - (2 * pePx) / palco.h;
    return { chao: meiaAltura * frac - ancoraPresa + r * 0.88, parede: meiaLargura * 0.92 - r };
  }

  // el lugar de cada anillo en el mundo (en coordenadas del grupo), para la inscripción fija: vao en px del cuadro, ancora = la
  // altura del grupo (el centro del espacio) en el mundo
  function mede(vao, ancora) {
    medePe();
    ancoraPresa = ancora;
    const { pxParaMundo: pm, distancia: d } = palco.mundo;
    const W = innerWidth, H = palco.h;
    // celular bajo (espacio corto): anillos un poco más pequeños, para caber entre el llamado y los contactos
    const banda = vao.baixo - vao.cima;
    const fator = emPe ? Math.min(1, 0.55 + banda / 560) : 1;
    for (const [i, a] of aneis.entries()) {
      // en el celular bajo, el anillo del centro de la derecha sale (no cabe con el de abajo)
      a.m.visible = !(emPe && i === 1 && banda < 300);
      a.escala = a.s * fator;
      a.m.scale.setScalar(a.escala);
      const k = (pm * (d - a.casa.z)) / d; // mundo por px en la profundidad del anillo
      const py = vao.cima + a.fv * (vao.baixo - vao.cima);
      a.casa.set(a.fx * W * k, (H / 2 - py) * k - ancora, a.casa.z);
      if (!a.p) a.p = a.casa.clone();
    }
  }

  return {
    grupo,
    mede,
    gravidade(sim) {
      gravidade = sim;
      medePe();
      // al encender, un empujón leve hacia los lados, para que cada uno caiga de una forma
      if (sim) for (const a of aneis) a.v.x += (Math.random() - 0.5) * 0.8;
      else for (const a of aneis) { a.giro.copy(a.giro0); a.v.y += 2.2; }
    },
    atualiza(dt, t, { ancoraY, mostra }) {
      grupo.visible = mostra;
      ancora = ancoraY;
      grupo.position.y = ancora;
      if (!mostra) return;
      const p = palco.ponteiro;
      for (const a of aneis) {
        if (!a.m.visible) continue;
        // el cursor cerca del anillo en la pantalla lo empuja lejos
        if (p.dentro && p.tipo === 'mouse') {
          tmp.copy(a.p);
          tmp.y += ancora;
          const s = palco.naTela(tmp);
          const dx = s.x - p.x, dy = s.y - p.y;
          const d = Math.hypot(dx, dy);
          const raio = 170;
          if (d < raio && d > 0.01) {
            const f = (1 - d / raio) * 16;
            a.v.x += (dx / d) * f * dt;
            a.v.y -= (dy / d) * f * dt;
          }
        }
        if (gravidade) {
          a.v.y -= 9.5 * dt;
          a.v.multiplyScalar(Math.exp(-dt * 0.25));
          a.p.addScaledVector(a.v, dt);
          const L = limites(a);
          if (a.p.y < L.chao) {
            a.p.y = L.chao;
            if (a.v.y < 0) a.v.y = -a.v.y * 0.62;
            if (Math.abs(a.v.y) < 0.25) a.v.y = 0;
            a.v.x *= 0.86;
            a.giro.multiplyScalar(0.8);
          }
          if (Math.abs(a.p.x) > L.parede) {
            a.p.x = Math.sign(a.p.x) * L.parede;
            a.v.x = -a.v.x * 0.6;
          }
        } else {
          // resorte subamortiguado hasta su lugar, con una flotación lenta encima (menor en la pantalla vertical)
          const fl = reduzido ? 0 : emPe ? 0.5 : 1;
          tmp.copy(a.casa);
          tmp.x += Math.sin(t * 0.4 + a.fase) * 0.07 * fl;
          tmp.y += Math.sin(t * 0.55 + a.fase * 1.3) * 0.09 * fl;
          const k = 5.5, c = 2.3;
          a.v.x += (-(a.p.x - tmp.x) * k - a.v.x * c) * dt;
          a.v.y += (-(a.p.y - tmp.y) * k - a.v.y * c) * dt;
          a.v.z += (-(a.p.z - tmp.z) * k - a.v.z * c) * dt;
          a.p.addScaledVector(a.v, dt);
        }
        a.m.position.copy(a.p);
        const vel = reduzido ? 0.25 : 1;
        a.m.rotation.x += (a.giro.x + a.v.y * 0.4) * dt * vel;
        a.m.rotation.y += (a.giro.y + a.v.x * 0.4) * dt * vel;
        a.m.rotation.z += a.giro.z * dt * vel;
      }
    },
  };
}
