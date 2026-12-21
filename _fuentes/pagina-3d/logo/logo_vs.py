"""Draw the VS monogram: the same slanted V (flat cuts) and an S made of two ring sectors whose top end is the blue dot.
Writes /home/claude/logo/vs.json (polygons in a 0..W x 0..100 box, y down) and prints an SVG.
Usage: python3 -I logo_vs.py <variant: a|b> [slant_deg]"""
import sys, json, math

variant = sys.argv[1] if len(sys.argv) > 1 else 'a'
slant = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0

TOP, BOT = 12.0, 90.0           # cap height 78, same as the V of the first logo
V = [(8, 12), (28, 12), (50, 65.6), (72, 12), (92, 12), (60, 90), (40, 90)]

th, tv = 17.5, 12.5              # S stroke: thicker on the sides, thinner on the curves' top and bottom (like type)
ry1 = 21.5
ry2 = (BOT - TOP + tv) / 2 - ry1  # the two bowls share the spine
rx1, rx2 = 26.0, 28.5
gap = 11.0
cx = 92 + gap + rx2
Y1 = TOP + ry1
Y2 = BOT - ry2


def pt(c, rx, ry, deg):
    a = math.radians(deg)
    return (c[0] + rx * math.cos(a), c[1] - ry * math.sin(a))


def arc(c, rx, ry, a0, a1, n=64):
    return [pt(c, rx, ry, a0 + (a1 - a0) * i / n) for i in range(n + 1)]


c1, c2 = (cx, Y1), (cx, Y2)
top_start = (float(sys.argv[3]) if len(sys.argv) > 3 else 96) if variant == 'a' else 30
bot_end = -150
S = []
S += arc(c1, rx1, ry1, top_start, 270)
S += arc(c2, rx2 - th, ry2 - tv, 90, bot_end)
S += arc(c2, rx2, ry2, bot_end, 90)
S += arc(c1, rx1 - th, ry1 - tv, 270, top_start)

dot = None
if variant == 'a':
    rd = 10.5
    d = pt(c1, rx1 - th / 2, ry1 - tv / 2, float(sys.argv[4]) if len(sys.argv) > 4 else 30)
    dot = (d[0], d[1], rd)

W = max(x for x, _ in S) + 8


def shear(points):
    k = math.tan(math.radians(slant))
    return [(x + (50 - y) * k, y) for x, y in points]


if slant:
    V2, S2 = shear(V), shear(S)
    if dot:
        (dx, dy), = shear([(dot[0], dot[1])]); dot = (dx, dy, dot[2])
else:
    V2, S2 = V, S

json.dump({'w': W, 'V': V2, 'S': S2, 'dot': dot}, open('/home/claude/logo/vs.json', 'w'))
f = lambda pts: 'M' + ' L'.join(f'{x:.2f} {y:.2f}' for x, y in pts) + 'Z'
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.1f} 100"><path d="{f(V2)}" fill="#eef2f7"/><path d="{f(S2)}" fill="#eef2f7"/>'
if dot:
    svg += f'<circle cx="{dot[0]:.2f}" cy="{dot[1]:.2f}" r="{dot[2]}" fill="#8db4ff"/>'
svg += '</svg>'
print(svg)
