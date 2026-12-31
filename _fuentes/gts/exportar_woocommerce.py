#!/usr/bin/env python3
"""Arma el CSV para cargar las bicis en WooCommerce (Productos > Importar).

    python3 _fuentes/gts/exportar_woocommerce.py salida.csv [base de las fotos]
"""
import csv
import json
import pathlib
import re
import sys

GTS = pathlib.Path(__file__).resolve().parents[2] / "gts"
FOTOS = "https://vittoriosacconi.github.io/gts/img/b/"


def modelos():
    js = next(GTS.glob("assets/scrollbar-*.js")).read_text()
    crudo = re.search(r"Rc=JSON\.parse\(`(.*?)`\)", js, re.S).group(1)
    return json.loads(crudo.replace("\\\\", "\\"))


def filas(base):
    foto = lambda f: f"{base}{f}.webp"
    for m in modelos():
        colores = m["colores"]
        comun = {"Published": 1, "Visibility in catalog": "visible", "Tax status": "taxable",
                 "In stock?": 1, "Attribute 1 name": "Color", "Attribute 1 visible": 1,
                 "Attribute 1 global": 0}
        padre = "GTS-" + m["slug"].removeprefix("gts-").upper()
        ficha = "".join(f"<li><strong>{a}:</strong> {b}</li>" for a, b in m["ficha"])
        yield comun | {
            "Type": "variable", "SKU": padre, "Name": m["nome"],
            "Short description": m["desc"], "Description": f'<p>{m["desc"]}</p><ul>{ficha}</ul>',
            "Categories": f'Bicicletas > Rodado {m["rodado"]}',
            "Images": ", ".join(foto(f) for c in colores for f in c["fotos"][:3]),
            "Attribute 1 value(s)": ", ".join(c["name"] for c in colores),
            "Attribute 1 default": colores[0]["name"],
        }
        for i, c in enumerate(colores):
            yield comun | {
                "Type": "variation", "SKU": c["sku"], "Name": f'{m["nome"]} - {c["name"]}',
                "Parent": padre, "Regular price": m["preco"], "Position": i,
                "Images": foto(c["fotos"][0]), "Attribute 1 value(s)": c["name"],
            }


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    lista = list(filas(sys.argv[2] if len(sys.argv) > 2 else FOTOS))
    columnas = ["Type", "SKU", "Name", "Published", "Visibility in catalog", "Short description",
                "Description", "Tax status", "In stock?", "Regular price", "Categories", "Images",
                "Parent", "Position", "Attribute 1 name", "Attribute 1 value(s)",
                "Attribute 1 visible", "Attribute 1 global", "Attribute 1 default"]
    with open(sys.argv[1], "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, columnas)
        w.writeheader()
        w.writerows(lista)
    print(f'{sum(x["Type"] == "variable" for x in lista)} modelos y '
          f'{sum(x["Type"] == "variation" for x in lista)} colores en {sys.argv[1]}')


if __name__ == "__main__":
    main()
