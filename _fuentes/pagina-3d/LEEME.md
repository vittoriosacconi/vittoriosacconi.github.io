# Página personal 3D (fuente)

Fuente de la versión 3D de la página de Vittorio (basada en la plantilla Magma: Vite + Three.js + Lenis).
La versión publicada es la carpeta `dist/` que sale de acá.

- `npm install` y después `npm run build` → `dist/`.
- Trabajos del pozo: `src/projetos.js` y las imágenes en `public/projetos/<id>/` (se generan con `node fonte/projetos.mjs` a partir de `fonte/prints/<id>/capa`, `1` y `2`).
- En la piedra de la sala va **el logo VS en 3D** (sin persona): las iniciales de Vittorio, con la S que termina en el
  punto azul. Formas en `src/gl/marca-forma.js` (las genera `logo/logo_vs.py a 0 88 30`), el 3D en `src/gl/marca3d.js`,
  activado en `src/config.js` con `AVATAR.logo` (`alto` y `base` en metros; en pantallas verticales se achica). Las luces son
  las de `src/gl/caio.js`. El logo plano (SVG y PNG) está en `logo/`.
- Colores en `src/styles/tokens.css` (`--brasa` es la luz azul de la escena).
- La página de siempre, debajo del descenso: `src/sections/pagina.html` y `pagina.css`.
