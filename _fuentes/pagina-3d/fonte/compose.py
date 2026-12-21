"""Compose work images side by side on a plain background (project covers and case images).
Usage: python3 -I compose.py <out> <W> <H> <bg_hex> <item_height_frac> <img[:top_frac]> [<img[:top_frac]> ...]
img:0.5 keeps only the top 50% of that image (for very tall menus)."""
import sys
from PIL import Image, ImageDraw, ImageFilter

out, W, H, bg, hf = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], float(sys.argv[5])
specs = sys.argv[6:]
ih = int(H * hf)
gap = int(W * 0.035)
items = []
for s in specs:
    path, _, frac = s.partition(":")
    im = Image.open(path).convert("RGB")
    if frac:
        a, _, b = frac.partition("-")
        top, bot = (float(a), float(b)) if b else (0.0, float(a))
        im = im.crop((0, int(im.height * top), im.width, int(im.height * bot)))
    im = im.resize((max(1, round(im.width * ih / im.height)), ih), Image.LANCZOS)
    items.append(im)
total = sum(i.width for i in items) + gap * (len(items) - 1)
if total > W * 0.92:  # too wide: shrink everything to fit
    k = W * 0.92 / total
    items = [i.resize((round(i.width * k), round(i.height * k)), Image.LANCZOS) for i in items]
    total = sum(i.width for i in items) + gap * (len(items) - 1)

canvas = Image.new("RGB", (W, H), bg)
r = max(8, int(min(W, H) * 0.018))
# soft shadow, drawn at quarter size
q = 4
sh = Image.new("L", (W // q, H // q), 0)
d = ImageDraw.Draw(sh)
x = (W - total) // 2
pos = []
for im in items:
    y = (H - im.height) // 2
    pos.append((x, y))
    d.rounded_rectangle(((x) // q, (y + int(H * 0.02)) // q, (x + im.width) // q, (y + im.height + int(H * 0.02)) // q), r // q, fill=150)
    x += im.width + gap
sh = sh.filter(ImageFilter.GaussianBlur(H * 0.03 / q)).resize((W, H), Image.BILINEAR)
canvas = Image.composite(Image.new("RGB", (W, H), "#000000"), canvas, sh.point(lambda v: int(v * 0.55)))
for im, (x, y) in zip(items, pos):
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), r, fill=255)
    canvas.paste(im, (x, y), m)
canvas.save(out)
print("ok", out, canvas.size)
