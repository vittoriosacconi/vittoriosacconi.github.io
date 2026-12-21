// El logo de Vittorio en 3D, parado en la piedra en el lugar del personaje: la "V" con el brazo derecho corto y el punto
// azul (se lee "Vi"). Sale de las mismas formas que el logo plano (viewBox 100 × 100, y para abajo): el cuerpo es un solo
// contorno (los dos brazos unidos) y el punto un círculo aparte. Se balancea despacio y flota un poco.
import * as THREE from 'three';

// contorno del logo en el viewBox del SVG (x, y con y para abajo)
const CORPO = [[8, 12], [28, 12], [50, 65.6], [57.2, 48], [77.2, 48], [60, 90], [40, 90]];
const PONTO = { x: 78, y: 22, r: 10.5 };
const CENTRO = { x: 48.25, y: 51 };   // centro de la caja del logo (x 8..88.5, y 11.5..90)

export function criaMarca({ alto = 1.3, celular = false } = {}) {
  const k = alto / 78.5;
  const p = (x, y) => new THREE.Vector2((x - CENTRO.x) * k, (CENTRO.y - y) * k);

  const corpo = new THREE.Shape(CORPO.map(([x, y]) => p(x, y)));
  const ponto = new THREE.Shape();
  const c = p(PONTO.x, PONTO.y);
  ponto.absarc(c.x, c.y, PONTO.r * k, 0, Math.PI * 2, false);

  const prof = 0.16;
  const opcoes = {
    depth: prof, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.014,
    bevelSegments: celular ? 2 : 4, curveSegments: celular ? 24 : 48,
  };
  const geoCorpo = new THREE.ExtrudeGeometry(corpo, opcoes);
  const geoPonto = new THREE.ExtrudeGeometry(ponto, opcoes);
  geoCorpo.translate(0, 0, -prof / 2);
  geoPonto.translate(0, 0, -prof / 2);

  const matCorpo = new THREE.MeshStandardMaterial({
    color: 0xeef2f8, roughness: 0.42, metalness: 0.12, emissive: 0x3a414d, emissiveIntensity: 0.55, envMapIntensity: 0,
  });
  const matPonto = new THREE.MeshStandardMaterial({
    color: 0x8db4ff, roughness: 0.45, metalness: 0.05, emissive: 0x4a6eb5, emissiveIntensity: 0.6, envMapIntensity: 0,
  });

  const marca = new THREE.Group();
  const mCorpo = new THREE.Mesh(geoCorpo, matCorpo);
  const mPonto = new THREE.Mesh(geoPonto, matPonto);
  marca.add(mCorpo, mPonto);
  return { marca, alto };
}
