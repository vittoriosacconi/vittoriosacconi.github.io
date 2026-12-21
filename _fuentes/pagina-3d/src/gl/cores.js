// Los colores de la escena que salen de la brasa (el token --brasa de src/styles/tokens.css): el fondo oscuro y la punta
// clara de las grietas, el brillo más caliente de la pared y el tono que la luz de la sala da a las pantallas de las
// tarjetas. Cada uno se ajustó para la brasa de la demo; al cambiar el token, sigue al color nuevo en la misma proporción.
import * as THREE from 'three';

const DEMO = new THREE.Color('#ff5a1a'); // la brasa de la demo, en la que se midieron los objetivos de abajo

// f(color) por la corrección que hace que f(brasa de la demo) dé exactamente el objetivo
function segue(cor, f, alvo) {
  const a = f(DEMO), b = f(cor);
  return new THREE.Vector3(...[0, 1, 2].map(i => (a[i] > 0 ? (b[i] * alvo[i]) / a[i] : alvo[i])));
}
const rgb = c => [c.r, c.g, c.b];
const pot = e => c => rgb(c).map(v => Math.pow(v, e));
// el color estirado hasta que el canal más fuerte valga 1, mezclado con el blanco
const tom = k => c => {
  const m = Math.max(c.r, c.g, c.b, 1e-6);
  return rgb(c).map(v => 1 - k + (k * v) / m);
};

export function coresDaBrasa(brasa) {
  return {
    escura: segue(brasa, rgb, [0.16, 0.018, 0.004]),        // el fondo de las grietas
    quente: segue(brasa, pot(0.45), [1.0, 0.36, 0.08]),     // la punta clara de las grietas
    clara: segue(brasa, pot(0.4), [1.0, 0.42, 0.16]),       // el centro más caliente de la pared de luz
    tela: segue(brasa, tom(0.15), [1.0, 0.88, 0.8]),        // la luz de la sala sobre las pantallas de las tarjetas
  };
}
