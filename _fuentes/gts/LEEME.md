# GTS en gtsbikes.com.ar

`dominio.py` arma la versión para el dominio propio a partir de la carpeta `gts/`, sin modificarla:
rutas desde la raíz, vista previa al compartir, `sitemap.xml`, `robots.txt` y `404.html`.
Los estilos y ajustes del 31/12/2026 están en `gts/assets/gts-mejoras.css`.

Configuración en Cloudflare Pages (conectado a este repositorio):

- Rama de producción: `main`
- Build command: `python3 _fuentes/gts/dominio.py dist`
- Build output directory: `dist`
- Build watch paths: `gts/*` y `_fuentes/gts/*`
- Dominios: `gtsbikes.com.ar` y `www.gtsbikes.com.ar`

## Tienda WooCommerce

1. `python3 _fuentes/gts/exportar_woocommerce.py productos.csv` arma el archivo para Productos > Importar.
2. La dirección de la tienda va en `gts/assets/tienda.js`. Sin ella, el carrito arma el pedido por correo.

El SKU de cada color en WooCommerce tiene que ser el código GTS (por ejemplo, 3351).
