// El hombre en 3D: de un GLB grande (lo que sale de un generador de imagen a 3D, con millones de triángulos y texturas de
// 4096 px) a los dos modelos que carga el sitio:
//   public/3d/homem.glb        computadora: ~140 mil triángulos, textura WebP de 2048 px
//   public/3d/homem-leve.glb   celular: ~50 mil triángulos, textura WebP de 1024 px
//
// 1. Centra el cuerpo: el eje del giro pasa por el torso (el promedio de la franja de la cintura al pecho), y no por el centro de la
//    caja, que los brazos abiertos desvían. Altura 2, pies hacia abajo, la mitad de la altura en y = 0.
// 2. Simplifica la malla (meshoptimizer; las costuras del atlas quedan fijas, sin agrietarse).
// 3. Una sola textura: la oclusión del ORM (los pliegues, las axilas, el hueco entre el brazo y el cuerpo) entra multiplicada en el
//    color, y el ORM y la normal salen (duplicarían la descarga por un detalle que no se ve al tamaño de la página).
// 4. Dilata las islas del atlas: el fondo entre ellas es oscuro y, reducido o en el mipmap, se filtraría como costura oscura en la
//    piel y en la ropa. La cobertura sale de la propia malla (los triángulos dibujados en el espacio de la textura).
// 5. Reduce la textura a WebP, cuantiza los vértices y comprime con meshopt (el GLTFLoader lee con el MeshoptDecoder).
//
//   node fonte/modelo.mjs fonte/3d/homem-original.glb --ry=-90
//
// --rx, --ry: giro extra en X y en Y (grados) para poner el cuerpo de pie y de frente a la cámara (+z). Cada generador
// entrega el cuerpo girado hacia un lado (el de la demo vino de frente a +x, de ahí el --ry=-90).
// Necesita dependencias que la demo no instala: npm install -E -D @gltf-transform/core@4.5.1
// @gltf-transform/extensions@4.5.1 @gltf-transform/functions@4.5.1 meshoptimizer@1.3.0 (sharp ya viene con el proyecto).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { simplify, weld, quantize, reorder, textureCompress, prune, dedup, transformMesh } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const SAIDA = join(AQUI, '../public/3d');
mkdirSync(SAIDA, { recursive: true });

const entrada = process.argv[2];
if (!entrada) throw new Error('uso: node fonte/modelo.mjs <archivo.glb> [--rx=grados]');
const grau = (nome) => Number((process.argv.find((a) => a.startsWith(`--${nome}=`)) ?? `--${nome}=0`).split('=')[1]) * Math.PI / 180;
const RX = grau('rx'), RY = grau('ry');
// cuánto de la oclusión entra en el color (0 = nada, 1 = toda)
const OCLUSAO = 0.55;

const VERSOES = [
  { nome: 'homem', triangulos: 140_000, textura: 2048, qualidade: 86 },
  { nome: 'homem-leve', triangulos: 50_000, textura: 1024, qualidade: 84 },
];

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;

// Blender exporta con Z hacia arriba y gira el nodo para Y hacia arriba: hornea la transformación del nodo en los vértices
function assa(doc) {
  const nos = doc.getRoot().listNodes();
  for (const node of nos) if (node.getMesh()) transformMesh(node.getMesh(), node.getWorldMatrix());
  for (const node of nos) node.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]);
  if (RX) {
    const c = Math.cos(RX), s = Math.sin(RX);
    for (const mesh of doc.getRoot().listMeshes()) transformMesh(mesh, [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
  }
  if (RY) {
    const c = Math.cos(RY), s = Math.sin(RY);
    for (const mesh of doc.getRoot().listMeshes()) transformMesh(mesh, [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  }
  return doc;
}

// --- 1. el cuerpo centrado (vale para las dos versiones: se calcula una vez en el original) ---
function enquadra(doc) {
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const pos = prim.getAttribute('POSITION').getArray();
  const idx = prim.getIndices().getArray();
  let y0 = Infinity, y1 = -Infinity;
  for (let i = 1; i < pos.length; i += 3) { y0 = Math.min(y0, pos[i]); y1 = Math.max(y1, pos[i]); }
  const altura = y1 - y0;
  // torso: triángulos con el centro entre 40% y 72% de la altura, ponderados por el área
  let sx = 0, sz = 0, sa = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const cy = (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3;
    const k = (cy - y0) / altura;
    if (k < 0.4 || k > 0.72) continue;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    sx += ((pos[a] + pos[b] + pos[c]) / 3) * area;
    sz += ((pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3) * area;
    sa += area;
  }
  return { cx: sx / sa, cz: sz / sa, cy: (y0 + y1) / 2, escala: 2 / altura };
}

function aplica(doc, { cx, cy, cz, escala }) {
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const acc = prim.getAttribute('POSITION');
    const p = acc.getArray().slice();
    for (let i = 0; i < p.length; i += 3) {
      p[i] = (p[i] - cx) * escala;
      p[i + 1] = (p[i + 1] - cy) * escala;
      p[i + 2] = (p[i + 2] - cz) * escala;
    }
    acc.setArray(p);
  }
}

// --- 3. la oclusión del ORM multiplicada en el color; ORM y normal salen ---
async function assaOclusao(doc) {
  for (const m of doc.getRoot().listMaterials()) {
    const cor = m.getBaseColorTexture();
    const orm = m.getOcclusionTexture() ?? m.getMetallicRoughnessTexture();
    if (cor && orm) {
      const a = await sharp(Buffer.from(cor.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const o = await sharp(Buffer.from(orm.getImage())).resize(a.info.width, a.info.height).removeAlpha().raw().toBuffer();
      const px = a.data;
      for (let i = 0, j = 0; i < px.length; i += 3, j += 3) {
        const k = 1 - OCLUSAO * (1 - o[j] / 255); // R del ORM = oclusión
        px[i] = px[i] * k; px[i + 1] = px[i + 1] * k; px[i + 2] = px[i + 2] * k;
      }
      const png = await sharp(px, { raw: a.info }).png({ compressionLevel: 3 }).toBuffer();
      cor.setImage(new Uint8Array(png)).setMimeType('image/png');
    }
    m.setOcclusionTexture(null).setMetallicRoughnessTexture(null).setNormalTexture(null).setEmissiveTexture(null);
  }
}

// --- 4. dilatación de las islas del atlas ---
async function dilata(doc) {
  const tex = doc.getRoot().listMaterials()[0].getBaseColorTexture();
  const img = sharp(Buffer.from(tex.getImage()));
  const { data, info } = await img.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const coberto = new Uint8Array(W * H);
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const uv = prim.getAttribute('TEXCOORD_0').getArray();
    const idx = prim.getIndices().getArray();
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 2, b = idx[t + 1] * 2, c = idx[t + 2] * 2;
      const x0 = uv[a] * W, y0 = uv[a + 1] * H, x1 = uv[b] * W, y1 = uv[b + 1] * H, x2 = uv[c] * W, y2 = uv[c + 1] * H;
      const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2) - 1)), maxX = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2) + 1));
      const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2) - 1)), maxY = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2) + 1));
      const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
      if (Math.abs(den) < 1e-12) continue;
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5, py = y + 0.5;
        const l0 = ((y1 - y2) * (px - x2) + (x2 - x1) * (py - y2)) / den;
        const l1 = ((y2 - y0) * (px - x2) + (x0 - x2) * (py - y2)) / den;
        const l2 = 1 - l0 - l1;
        if (l0 >= -1e-4 && l1 >= -1e-4 && l2 >= -1e-4) coberto[y * W + x] = 1;
      }
    }
  }
  // BFS desde los bordes de las islas: cada texel vacío recibe el color del vecino cubierto más cercano (hasta ALCANCE px)
  const ALCANCE = Math.round(W / 256); // 16 px en 4096
  const dist = new Uint8Array(W * H);
  let fila = new Int32Array(W * H);
  let n = 0;
  for (let i = 0; i < W * H; i++) if (coberto[i]) { dist[i] = 1; fila[n++] = i; }
  let cobertos = n;
  for (let passo = 1; passo <= ALCANCE; passo++) {
    const prox = new Int32Array(n * 4);
    let m = 0;
    for (let k = 0; k < n; k++) {
      const i = fila[k], x = i % W, y = (i / W) | 0;
      const viz = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1];
      for (const j of viz) {
        if (j < 0 || dist[j]) continue;
        dist[j] = passo + 1;
        data[j * 3] = data[i * 3]; data[j * 3 + 1] = data[i * 3 + 1]; data[j * 3 + 2] = data[i * 3 + 2];
        prox[m++] = j;
      }
    }
    fila = prox;
    n = m;
  }
  const png = await sharp(data, { raw: info }).png({ compressionLevel: 3 }).toBuffer();
  tex.setImage(new Uint8Array(png)).setMimeType('image/png');
  return { W, H, cobertura: cobertos / (W * H) };
}

const quadro = enquadra(assa(await io.read(entrada)));
console.log('pivote', quadro);

for (const v of VERSOES) {
  const doc = assa(await io.read(entrada));
  aplica(doc, quadro);
  for (const m of doc.getRoot().listMaterials()) {
    m.setRoughnessFactor(0.82).setMetallicFactor(0);
    for (const e of m.listExtensions()) m.setExtension(e.extensionName, null);
  }
  await assaOclusao(doc);
  await doc.transform(prune());
  const prim0 = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const antes = prim0.getIndices().getCount() / 3;
  await doc.transform(
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: v.triangulos / antes, error: 0.002 }),
  );
  const depois = doc.getRoot().listMeshes()[0].listPrimitives()[0].getIndices().getCount() / 3;
  const d = await dilata(doc);
  await doc.transform(
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [v.textura, v.textura], quality: v.qualidade, effort: 6 }),
    quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }),
    reorder({ encoder: MeshoptEncoder }),
    dedup(),
    prune(),
  );
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  const destino = join(SAIDA, `${v.nome}.glb`);
  await io.write(destino, doc);
  const { size } = await import('node:fs').then((fs) => fs.statSync(destino));
  console.log(v.nome, `${Math.round(antes)} → ${Math.round(depois)} triángulos`, `atlas cubierto ${(d.cobertura * 100).toFixed(0)}%`, `${(size / 1024).toFixed(0)} KB`);
}
