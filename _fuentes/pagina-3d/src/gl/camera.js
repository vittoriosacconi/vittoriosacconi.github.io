// El camino de la cámara, de 0 (en lo alto del pozo, mirando hacia abajo) a 1 (en la sala, a la altura de Caio).
// Primero baja por el eje girando; después orbita alrededor de Caio, de arriba hasta el frente, y se endereza.
import * as THREE from 'three';
import { RAIO, TOPO } from './poco.js';

const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const janela = (p, a, b) => lim((p - a) / (b - a));
const sobeDesce = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);     // easeInOutCubic
const suave = t => -(Math.cos(Math.PI * t) - 1) / 2;                                       // easeInOutSine
const sai = t => 1 - Math.pow(1 - t, 3);                                                   // easeOutCubic
const grau = Math.PI / 180;

// punto alrededor del cual orbita la cámara (el pecho de Caio, un poco más abajo)
const PIVO = new THREE.Vector3(0, 1.22, 0);
const ALTURA_TOPO = 5.7;  // cuánto queda la cámara por encima del borde del pozo en el home
const ANEL = 0.93;        // horizontal: el anillo de afuera ocupa 93% de la media altura de la pantalla

// En vertical (celular), el anillo queda en el hueco entre el texto de arriba y el botón de abajo, con el radio limitado
// por el ancho (60% de él) y por la altura visible que sobra. El hero.css hace la misma cuenta para el tamaño del título.
export const TOPO_LIVRE = 150;
export const PE_LIVRE = 80;

// pantalla: w × h es el canvas (100lvh, no cambia con la barra de Safari); hv es la altura visible en la apertura
// (100svh). Devuelve el radio del anillo en fracciones de la media altura y cuántos px baja su centro respecto del
// centro del canvas.
export function enquadra({ w, h, hv }) {
  if (w > h) return { anel: ANEL, desvio: 0 };
  const raio = Math.max(0.3 * w, Math.min(0.6 * w, (hv - TOPO_LIVRE - PE_LIVRE) / 2));
  const centro = (TOPO_LIVRE + hv - PE_LIVRE) / 2;
  return { anel: raio / (h / 2), desvio: centro - h / 2 };
}

export function fovDoTopo(anel) {
  // el borde de arriba del pozo (radio RAIO, a ALTURA_TOPO de la cámara) cae a anel × media altura del centro del anillo
  return 2 * Math.atan((RAIO / ALTURA_TOPO) / anel) / grau;
}

// los números del camino en un solo lugar (el laboratorio del dev los mueve en vivo)
export const AJUSTE = {
  dSala: 4.4,          // distancia al pivote en la sala (m), horizontal
  dSalaRetrato: 4.45,  // y en vertical
  phiFim: 86,          // cuánto se endereza la cámara al final (90 = horizontal)
  vies: 3,             // inclinación extra al final (grados, + = hacia arriba)
  fovSala: 52,         // lente de la sala en horizontal (grados, vertical)
  fovRetrato: 34,      // cuánto se abre de más la lente en vertical
  giro: -74,           // giro alrededor del eje durante la bajada (grados)
};

export function fovDaSala(aspecto) {
  // en el celular (vertical) la lente se abre para que quepan Caio y un pedazo de la pared
  return aspecto >= 1 ? AJUSTE.fovSala : AJUSTE.fovSala + (1 - aspecto) * AJUSTE.fovRetrato;
}

export function poseDaCamera(p, tela, extra = { x: 0, y: 0 }) {
  const aspecto = tela.w / tela.h;
  const alto = TOPO + ALTURA_TOPO;
  // distancia al pivote: baja de lo alto hasta la sala
  const dTopo = alto - PIVO.y;
  const dSala = aspecto >= 1 ? AJUSTE.dSala : AJUSTE.dSalaRetrato;
  const d = THREE.MathUtils.lerp(dTopo, dSala, sobeDesce(janela(p, 0, 0.64)));
  // órbita: de arriba (0°) hasta casi de frente
  const phi = AJUSTE.phiFim * grau * suave(janela(p, 0.4, 1));
  // giro alrededor del eje durante la bajada (desaparece al final)
  const psi = AJUSTE.giro * grau * (1 - sobeDesce(janela(p, 0, 0.86)));
  const vies = AJUSTE.vies * grau * suave(janela(p, 0.55, 1));

  const pos = new THREE.Vector3(
    PIVO.x + d * Math.sin(phi) * Math.sin(psi),
    PIVO.y + d * Math.cos(phi),
    PIVO.z + d * Math.sin(phi) * Math.cos(psi),
  );
  // el mouse solo mueve en la sala
  const naSala = sai(janela(p, 0.8, 1));
  pos.x += extra.x * 0.32 * naSala;
  pos.y += extra.y * 0.14 * naSala;

  const pitch = -(Math.PI / 2 - phi) + vies + extra.y * 1.6 * grau * naSala;
  const yaw = psi - extra.x * 2.4 * grau * naSala;
  const fov = THREE.MathUtils.lerp(fovDoTopo(tela.anel), fovDaSala(aspecto), suave(janela(p, 0.18, 1)));
  // el centro del anillo baja al hueco libre del celular solo en el home; en el descenso vuelve al centro
  const desvio = tela.desvio * (1 - suave(janela(p, 0, 0.45)));
  return { pos, pitch, yaw, fov, desvio };
}

export function aplica(camera, pose, tela) {
  camera.position.copy(pose.pos);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(pose.pitch, pose.yaw, 0);
  camera.fov = pose.fov;
  if (Math.abs(pose.desvio) > 0.25) camera.setViewOffset(tela.w, tela.h, 0, -pose.desvio, tela.w, tela.h);
  else if (camera.view?.enabled) camera.clearViewOffset();
  else camera.updateProjectionMatrix();
}
