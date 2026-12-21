# Página personal 3D (fuente)

Fuente de la versión 3D de la página de Vittorio (basada en la plantilla Magma: Vite + Three.js + Lenis).
La versión publicada es la carpeta `dist/` que sale de acá.

- `npm install` y después `npm run build` → `dist/`.
- Trabajos del pozo: `src/projetos.js` y las imágenes en `public/projetos/<id>/` (se generan con `node fonte/projetos.mjs` a partir de `fonte/prints/<id>/capa`, `1` y `2`).
- La persona de la sala: `public/modelo/vittorio.glb` (y `-celular.glb`), configurada en `src/config.js` (`AVATAR`). Es el avatar
  Male_Adult_06 de Microsoft Rocketbox (MIT, ver `fonte/avatar/LICENCA-ROCKETBOX.txt`), con la ropa y el pelo cambiados para
  parecerse a Vittorio (`fonte/avatar/recolor06.py`: remera roja → campera negra, jean azul → gris, pelo más oscuro) y armado
  con `fonte/avatar/monta.py` en Blender (clips de respiración `parado` y `olhando`). Después se comprime con
  `npx @gltf-transform/cli@4.5.1 optimize ... --compress meshopt --texture-compress webp --texture-size 2048|1024 --simplify false`.
- Colores en `src/styles/tokens.css` (`--brasa` es la luz azul de la escena).
- La página de siempre, debajo del descenso: `src/sections/pagina.html` y `pagina.css`.
