import * as THREE from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
const S = 1.3; // alto de la W dentro de la caja de 2 del hombre
const T = 0.17; // medio grosor del trazo
const P = [[-1.08, 0.83], [-0.54, -0.83], [0, 0.42], [0.54, -0.83], [1.08, 0.83]];
const geos = [];
for (let i = 0; i < P.length - 1; i++) {
  const [x1, y1] = P[i], [x2, y2] = P[i + 1];
  const L = Math.hypot(x2 - x1, y2 - y1);
  const s = new THREE.Shape();
  s.moveTo(0, -T); s.lineTo(L, -T); s.absarc(L, 0, T, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(0, T); s.absarc(0, 0, T, Math.PI / 2, Math.PI * 1.5, false);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 5, curveSegments: 24 });
  g.translate(0, 0, -0.15);
  g.rotateZ(Math.atan2(y2 - y1, x2 - x1));
  g.translate(x1, y1, 0);
  geos.push(g.toNonIndexed());
}
let n = 0; for (const g of geos) n += g.attributes.position.count;
const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
let o = 0;
for (const g of geos) { g.computeVertexNormals(); pos.set(g.attributes.position.array, o); nor.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; }
// recentra: altura total 2, centro en 0
const b = new THREE.Box3().setFromArray(pos); const h = b.max.y - b.min.y, cy = (b.max.y + b.min.y) / 2, cx = (b.max.x + b.min.x) / 2;
for (let i = 0; i < pos.length; i += 3) { pos[i] = (pos[i] - cx) * S / h; pos[i + 1] = (pos[i + 1] - cy) * S / h; pos[i + 2] *= S / h; }
console.log('ancho/alto', ((b.max.x - b.min.x) / h).toFixed(3), 'vértices', n);
const doc = new Document(); const buf = doc.createBuffer();
const mat = doc.createMaterial('w').setBaseColorFactor([0.93, 0.92, 0.9, 1]).setRoughnessFactor(0.22).setMetallicFactor(0);
const prim = doc.createPrimitive().setMaterial(mat)
  .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buf))
  .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(nor).setBuffer(buf));
const mesh = doc.createMesh('w').addPrimitive(prim);
doc.createScene().addChild(doc.createNode('w').setMesh(mesh));
const io = new NodeIO();
await io.write(process.argv[2] + '/homem.glb', doc);
await io.write(process.argv[2] + '/homem-leve.glb', doc);
