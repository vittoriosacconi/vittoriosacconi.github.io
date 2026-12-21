// Genera las imágenes de los proyectos del pozo a partir de capturas de tus sitios (o de cualquier imagen del trabajo).
// Uso (desde la raíz del proyecto): node fonte/projetos.mjs            (todos los proyectos de fonte/prints/)
//                                   node fonte/projetos.mjs aurora pico  (solo esos)
//
// Entrada, una carpeta por proyecto, con el mismo id de la lista de src/projetos.js:
//   fonte/prints/<id>/capa.png   la primera pantalla del sitio, en el ancho de la computadora (1440 px o más). Se vuelve
//                                la textura de la tarjeta en el pozo y la imagen de arriba del case. Se corta desde arriba
//                                en la proporción 1.74 : 1 (la de las tarjetas): lo que queda debajo de eso no aparece.
//   fonte/prints/<id>/1.png      otras dos secciones del sitio (u otras imágenes del proyecto), mostradas enteras en el
//   fonte/prints/<id>/2.png      case, en la proporción en que vengan. Sin ellas, el case repite la portada.
// Vale .png, .jpg, .jpeg o .webp.
//
// Salida en public/projetos/<id>/: capa.webp (1600 px), card.webp (1024), card-p.webp (512, la tarjeta del celular),
// 1.webp y 2.webp (1600). Correrlo de nuevo sobrescribe.
import sharp from 'sharp';
import { mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = join(import.meta.dirname, '..');
const ENTRADA = join(RAIZ, 'fonte/prints');
const SAIDA = join(RAIZ, 'public/projetos');
const PROP = 1.74; // ancho ÷ alto de las tarjetas y de la portada
const TIPOS = ['.png', '.jpg', '.jpeg', '.webp'];

const acha = (dir, nome) => TIPOS.map(t => join(dir, nome + t)).find(existsSync);

if (!existsSync(ENTRADA)) {
  console.error('Falta la carpeta fonte/prints/ (una carpeta por proyecto, con capa, 1 y 2). Mira el encabezado de este archivo.');
  process.exit(1);
}
const pedidos = process.argv.slice(2);
const ids = pedidos.length
  ? pedidos
  : (await readdir(ENTRADA, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name).sort();

let erros = 0;
for (const id of ids) {
  const dir = join(ENTRADA, id);
  const capa = acha(dir, 'capa');
  if (!capa) {
    console.error(`${id}: falta fonte/prints/${id}/capa.png (o .jpg/.webp)`);
    erros++;
    continue;
  }
  const destino = join(SAIDA, id);
  await mkdir(destino, { recursive: true });

  // la portada: desde arriba, en la proporción de las tarjetas (una captura más baja que eso se corta de los lados, por el centro)
  const m = await sharp(capa).metadata();
  const h = Math.min(m.height, Math.round(m.width / PROP));
  const w = Math.min(m.width, Math.round(h * PROP));
  const base = sharp(capa).extract({ left: Math.round((m.width - w) / 2), top: 0, width: w, height: h });
  await base.clone().resize(1600).webp({ quality: 82 }).toFile(join(destino, 'capa.webp'));
  await base.clone().resize(1024).webp({ quality: 80 }).toFile(join(destino, 'card.webp'));
  await base.clone().resize(512).webp({ quality: 78 }).toFile(join(destino, 'card-p.webp'));

  // las dos secciones, enteras
  const faltam = [];
  for (const n of ['1', '2']) {
    const f = acha(dir, n);
    if (!f) faltam.push(n);
    await (f ? sharp(f) : base.clone()).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 })
      .toFile(join(destino, `${n}.webp`));
  }
  console.log(`${id}: ok${faltam.length ? ` (sin ${faltam.join(' y ')}: el case repite la portada)` : ''}`);
}
if (erros) process.exit(1);
