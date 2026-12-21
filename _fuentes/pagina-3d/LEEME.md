# Página personal 3D (fuente)

Fuente de la versión 3D de la página de Vittorio (basada en la plantilla Magma: Vite + Three.js + Lenis).
La versión publicada es la carpeta `dist/` que sale de acá.

- `npm install` y después `npm run build` → `dist/`.
- Trabajos del pozo: `src/projetos.js` y las imágenes en `public/projetos/<id>/` (se generan con `node fonte/projetos.mjs` a partir de `fonte/prints/<id>/capa`, `1` y `2`).
- La foto de Vittorio en la sala: `public/modelo/vittorio.webp` (y `-celular`), configurada en `src/config.js` (`AVATAR.imagem`).
- Colores en `src/styles/tokens.css` (`--brasa` es la luz azul de la escena).
- La página de siempre, debajo del descenso: `src/sections/pagina.html` y `pagina.css`.
