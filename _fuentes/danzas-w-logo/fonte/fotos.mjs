// Las fotos de las tarjetas que giran alrededor del hombre: cada PNG de fonte/fotos/<nombre>.png se vuelve
// public/img/cartoes/<nombre>.webp, con el lado mayor en 1100 px (el panel muestra la foto en hasta ~460 × 620 px de pantalla,
// nítida en pantalla 2×). El <nombre> es el `img` de la tarjeta en src/dados.js.
//
//   npm run fotos                 convierte las que todavía no existen en public/img/cartoes/
//   npm run fotos -- --todas      rehace todas
//   npm run fotos -- afro batalha solo esas
import sharp from 'sharp';
import { readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const ORIGEM = join(AQUI, 'fotos');
const SAIDA = join(AQUI, '../public/img/cartoes');
mkdirSync(SAIDA, { recursive: true });
const args = process.argv.slice(2);
const todas = args.includes('--todas');
const nomes = args.filter((a) => !a.startsWith('--'));
if (!existsSync(ORIGEM)) throw new Error('Pon las fotos en fonte/fotos/<nombre>.png (el nombre es el img de la tarjeta en src/dados.js).');
for (const f of readdirSync(ORIGEM).filter((f) => /\.(png|jpe?g)$/i.test(f))) {
  const nome = f.replace(/\.(png|jpe?g)$/i, '');
  if (nomes.length && !nomes.includes(nome)) continue;
  const destino = join(SAIDA, `${nome}.webp`);
  if (!todas && !nomes.length && existsSync(destino)) continue;
  await sharp(join(ORIGEM, f))
    .resize({ width: 1100, height: 1100, fit: 'inside' })
    .webp({ quality: 80, effort: 6, smartSubsample: true })
    .toFile(destino);
  console.log('ok', `public/img/cartoes/${nome}.webp`);
}
