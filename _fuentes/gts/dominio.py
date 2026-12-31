#!/usr/bin/env python3
"""Arma la versión de GTS para https://gtsbikes.com.ar a partir de la carpeta gts/.

Uso, desde la raíz del repositorio:  python3 _fuentes/gts/dominio.py dist
No modifica gts/ (la versión de vittoriosacconi.github.io/gts/).
"""
import html
import json
import re
import shutil
import sys
from pathlib import Path

DOMINIO = "https://gtsbikes.com.ar"
RAIZ = Path(__file__).resolve().parents[2]
ORIGEN = RAIZ / "gts"


def cabecera(texto, ruta, imagen):
    titulo = re.search(r"<title>(.*?)</title>", texto, re.S).group(1)
    desc = re.search(r'<meta name="description" content="(.*?)">', texto, re.S).group(1)
    url = DOMINIO + ruta
    extra = (
        f'<link rel="canonical" href="{url}">\n'
        f'<meta property="og:type" content="website">\n'
        f'<meta property="og:locale" content="es_AR">\n'
        f'<meta property="og:site_name" content="GTS">\n'
        f'<meta property="og:title" content="{titulo}">\n'
        f'<meta property="og:description" content="{desc}">\n'
        f'<meta property="og:url" content="{url}">\n'
        f'<meta property="og:image" content="{DOMINIO}{html.escape(imagen)}">\n'
    )
    precio = re.search(r'<p class="pp__price"[^>]*>\$ ([\d.]+)', texto)
    if precio:
        datos = {
            "@context": "https://schema.org", "@type": "Product",
            "name": html.unescape(re.search(r'<h1 class="pp__name"[^>]*>(.*?)</h1>', texto).group(1)),
            "description": html.unescape(desc), "image": DOMINIO + imagen,
            "brand": {"@type": "Brand", "name": "GTS"},
            "offers": {"@type": "Offer", "url": url, "priceCurrency": "ARS",
                       "price": precio.group(1).replace(".", "")},
        }
        extra += f'<script type="application/ld+json">{json.dumps(datos, ensure_ascii=False)}</script>\n'
    return texto.replace("</head>", extra + "</head>", 1)


def main():
    destino = Path(sys.argv[1] if len(sys.argv) > 1 else "dist").resolve()
    if destino == RAIZ or ORIGEN == destino or ORIGEN in destino.parents or destino in ORIGEN.parents:
        sys.exit("Elegí una carpeta de salida nueva, por ejemplo dist")
    if destino.exists():
        if not (destino / ".gts-dominio").exists():
            sys.exit(f"{destino} ya existe y no la creó este programa")
        shutil.rmtree(destino)
    shutil.copytree(ORIGEN, destino)
    (destino / ".gts-dominio").touch()

    for f in destino.rglob("*"):
        if f.suffix in {".html", ".js", ".css"}:
            f.write_text(f.read_text("utf-8").replace("/gts/", "/"), "utf-8")

    rutas = []
    for f in sorted(destino.rglob("index.html")):
        carpeta = f.parent.relative_to(destino).as_posix()
        ruta = "/" if carpeta == "." else f"/{carpeta}/"
        texto = f.read_text("utf-8")
        if ruta == "/":
            imagen = "/img/og.jpg"
        else:
            imagen = re.search(r'data-zoom="0".*?<img src="([^"?]+)', texto, re.S).group(1)
        f.write_text(cabecera(texto, ruta, imagen), "utf-8")
        rutas.append(ruta)

    urls = "".join(f"  <url><loc>{DOMINIO}{r}</loc></url>\n" for r in rutas)
    (destino / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "</urlset>\n", "utf-8")
    (destino / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {DOMINIO}/sitemap.xml\n", "utf-8")
    (destino / "404.html").write_text(
        '<!doctype html><html lang="es"><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Página no encontrada — GTS</title>'
        '<body style="font-family:system-ui,sans-serif;display:grid;place-content:center;min-height:90vh;text-align:center">'
        '<h1>No encontramos esta página</h1><p><a href="/" style="color:inherit">Volver a GTS</a></p></body></html>', "utf-8")
    print(f"{len(rutas)} páginas listas en {destino}")


if __name__ == "__main__":
    main()
