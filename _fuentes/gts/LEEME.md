# GTS en gtsbikes.com.ar

`dominio.py` arma la versión para el dominio propio a partir de la carpeta `gts/`, sin modificarla:
rutas desde la raíz, vista previa al compartir, `sitemap.xml`, `robots.txt` y `404.html`.
También oculta el ícono "Cuenta", porque ese ingreso todavía no envía ningún correo.

Configuración en Cloudflare Pages (conectado a este repositorio):

- Rama de producción: `main`
- Build command: `python3 _fuentes/gts/dominio.py dist`
- Build output directory: `dist`
- Build watch paths: `gts/*` y `_fuentes/gts/*`
- Dominios: `gtsbikes.com.ar` y `www.gtsbikes.com.ar`
