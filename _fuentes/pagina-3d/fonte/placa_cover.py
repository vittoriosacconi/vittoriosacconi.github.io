"""Instagram post on a blurred copy of itself (fills the horizontal card with the post's own colors).
Usage: python3 -I placa_cover.py <in> <out> <W> <H> <height_frac> [crop: top_frac-bottom_frac]
With crop, the selected band of the post is shown full-width instead (a horizontal detail)."""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

src, out, W, H, hf = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5])
crop = sys.argv[6] if len(sys.argv) > 6 else None
im = Image.open(src).convert("RGB")

if crop:
    a, b = (float(v) for v in crop.split("-"))
    band = im.crop((0, int(im.height * a), im.width, int(im.height * b)))
    # cover W x H keeping the band's ratio (cut the sides if needed)
    k = max(W / band.width, H / band.height)
    band = band.resize((round(band.width * k), round(band.height * k)), Image.LANCZOS)
    x0, y0 = (band.width - W) // 2, (band.height - H) // 2
    band.crop((x0, y0, x0 + W, y0 + H)).save(out, quality=92)
    print("ok", out); sys.exit()

# background: the post scaled to cover, blurred at quarter size, darkened
q = 4
k = max(W / im.width, H / im.height)
bg = im.resize((max(1, round(im.width * k / q)), max(1, round(im.height * k / q))), Image.BILINEAR)
bg = bg.filter(ImageFilter.GaussianBlur(18))
bg = bg.resize((round(im.width * k), round(im.height * k)), Image.BILINEAR)
x0, y0 = (bg.width - W) // 2, (bg.height - H) // 2
bg = bg.crop((x0, y0, x0 + W, y0 + H))
bg = ImageEnhance.Brightness(bg).enhance(0.5)

ih = int(H * hf)
fg = im.resize((round(im.width * ih / im.height), ih), Image.LANCZOS)
x, y = (W - fg.width) // 2, (H - fg.height) // 2
r = max(10, int(ih * 0.025))
sh = Image.new("L", (W // q, H // q), 0)
ImageDraw.Draw(sh).rounded_rectangle((x // q, (y + int(H * 0.02)) // q, (x + fg.width) // q, (y + fg.height + int(H * 0.02)) // q), r // q, fill=170)
sh = sh.filter(ImageFilter.GaussianBlur(H * 0.03 / q)).resize((W, H), Image.BILINEAR)
bg = Image.composite(Image.new("RGB", (W, H), "#000000"), bg, sh.point(lambda v: int(v * 0.6)))
m = Image.new("L", fg.size, 0)
ImageDraw.Draw(m).rounded_rectangle((0, 0, fg.width - 1, fg.height - 1), r, fill=255)
bg.paste(fg, (x, y), m)
bg.save(out, quality=92)
print("ok", out)
