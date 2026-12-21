// El logo de Vittorio en 3D, parado en la piedra en el lugar del personaje: sus iniciales VS, con la S que termina en el
// punto azul. Sale de las mismas formas que el logo plano (src/gl/marca-forma.js, y para abajo): la V y la S son dos
// contornos y el punto un círculo aparte. Se balancea despacio y flota un poco.
import * as THREE from 'three';

import { V, S, PONTO } from './marca-forma.js';

// caja del logo: x de la V a la punta de la S o del punto, y de 12 a 90 (altura de las letras)
const XMAX = Math.max(...S.map(p => p[0]), PONTO.x + PONTO.r);
const CENTRO = { x: (8 + XMAX) / 2, y: 51 };

export function criaMarca({ alto = 1.3, celular = false } = {}) {
  const k = alto / 78;
  const p = (x, y) => new THREE.Vector2((x - CENTRO.x) * k, (CENTRO.y - y) * k);

  const corpo = [new THREE.Shape(V.map(([x, y]) => p(x, y))), new THREE.Shape(S.map(([x, y]) => p(x, y)))];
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
