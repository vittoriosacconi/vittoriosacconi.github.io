"""Male_Adult_06 parecido a Vittorio: remera roja -> campera negra, jean azul -> gris claro, pelo más oscuro.
Usage: python3 -I recolor06.py <tex_dir>"""
import sys, os
import numpy as np
from PIL import Image
T = sys.argv[1]

def hsv(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(-1), a.min(-1)
    d = mx - mn + 1e-6
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    s = np.where(mx > 0, (mx - mn) / (mx + 1e-6), 0)
    return h, s, mx

def soft(m, k=5):
    im = Image.fromarray((m * 255).astype(np.uint8)).resize((m.shape[1] // 4, m.shape[0] // 4), Image.BILINEAR)
    from PIL import ImageFilter
    im = im.filter(ImageFilter.GaussianBlur(k / 4)).resize((m.shape[1], m.shape[0]), Image.BILINEAR)
    return np.asarray(im).astype(np.float32) / 255

# cuerpo
p = os.path.join(T, 'm011_body_color.tga')
im = Image.open(p).convert('RGB'); a = np.asarray(im).astype(np.float32) / 255
h, s, v = hsv(a)
lum = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
H0, W0 = h.shape
y0, x0 = np.mgrid[0:H0, 0:W0]
maos = ((y0 > 0.848 * H0) & ((x0 < 0.3 * W0) | (x0 > 0.7 * W0))) | ((x0 < 0.3 * W0) & (y0 > 0.73 * H0))
centro = (x0 > 0.32 * W0) & (x0 < 0.68 * W0) & (y0 > 0.38 * H0) & (y0 < 0.56 * H0)
rojo = ((((h < 14) | (h > 346)) & (s > 0.42) & (v > 0.12)) | (centro & ((h < 22) | (h > 340)) & (s > 0.22))) & ~maos
rojo = rojo.astype(np.float32)
rojo = np.clip(soft(rojo, 3) * 1.4, 0, 1)
ref = np.median(lum[rojo > 0.9])
negro = np.clip(lum / ref, 0.25, 1.8)[..., None] * np.array([0.085, 0.088, 0.098], np.float32)
H, W = lum.shape
yy, xx = np.mgrid[0:H, 0:W]
zona_jean = (yy < 0.45 * H) & ((xx < 0.31 * W) | (xx > 0.69 * W))
azul = (zona_jean & (h > 150) & (h < 250) & (s > 0.08)).astype(np.float32)
azul = soft(azul, 3)
gris = np.clip(lum[..., None] * 1.4 + 0.1, 0, 1) * np.array([0.9, 0.9, 0.91], np.float32)
out = a * (1 - rojo[..., None]) + negro * rojo[..., None]
out = out * (1 - azul[..., None]) + gris * azul[..., None]
Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(p)

# pelo (cabeza): más oscuro fuera de la cara
p = os.path.join(T, 'm011_head_color.tga')
im = Image.open(p).convert('RGB'); a = np.asarray(im).astype(np.float32) / 255
H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]
h, s, v = hsv(a); lum = a @ np.array([0.2126, 0.7152, 0.0722], np.float32)
cara = ((xx - 0.5 * W) / (0.255 * W)) ** 2 + ((yy - 0.33 * H) / (0.29 * H)) ** 2 < 1
pelo = ((yy < 0.48 * H) & ~cara & (lum < 0.58) & (s > 0.2) & (h > 10) & (h < 50)).astype(np.float32)
pelo = soft(pelo, 4)
out = a * (1 - pelo[..., None] * 0.52)
Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(p)

# mechones (opacidad): mismo oscurecido, con el alfa intacto
p = os.path.join(T, 'm011_opacity_color.tga')
im = Image.open(p).convert('RGBA'); a = np.asarray(im).astype(np.float32)
a[..., :3] *= 0.5
Image.fromarray(a.astype(np.uint8), 'RGBA').save(p)
print('ok')
