"""Makes the image textures in public/tex.

Usage: python tools/textures.py <folder with the scans> <output folder>
Needs numpy, scipy and Pillow.

The wood scans are CC0 from polyhaven.com. Download the 4K diffuse JPG of each and name them
walnut_veneer_02_4k.jpg, smoked_walnut_veneer_4k.jpg and white_maple_veneer_4k.jpg.
Walnut is stored as grey "figure" maps. The colour is put on in the shader, so each drawer can differ.
"""
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

src, out = sys.argv[1], sys.argv[2]


def figure(name):
    a = np.asarray(Image.open(f"{src}/{name}_4k.jpg").convert("RGB"), np.float32) / 255
    g = a @ np.array([0.3, 0.5, 0.2], np.float32)
    g = g - gaussian_filter(g, 500, mode="wrap")  # keep the grain, drop the broad stains
    g = g / (g.std() * 5.2) + 0.5
    im = Image.fromarray((np.clip(g, 0, 1) * 255).astype("uint8")).resize((2048, 2048), Image.LANCZOS)
    im.save(f"{out}/{name}.webp", quality=68, method=6)


figure("walnut_veneer_02")
figure("smoked_walnut_veneer")
maple = Image.open(f"{src}/white_maple_veneer_4k.jpg").convert("RGB")
maple.resize((768, 768)).save(f"{out}/maple.webp", quality=80)

# plaster, own work: R is mottling, G and B are the surface slope
rng = np.random.default_rng(7)
n = 1024


def noise(s, sy=None):
    x = gaussian_filter(rng.standard_normal((n, n)), (sy or s, s), mode="wrap")
    return x / x.std()


mottle = noise(110) * 0.55 + noise(40) * 0.3 + noise(10) * 0.1 + noise(1.6) * 0.12
height = noise(30, 22) + noise(7) * 0.16 + noise(2.0) * 0.045 + noise(1.0) * 0.012
gy, gx = np.gradient(np.pad(height, 1, mode="wrap"))
gx, gy = gx[1:-1, 1:-1], gy[1:-1, 1:-1]
plaster = np.stack([0.5 + mottle * 0.17, 0.5 + gx * 3.2, 0.5 + gy * 3.2], -1).clip(0, 1)
Image.fromarray((plaster * 255).astype("uint8")).save(f"{out}/plaster.webp", quality=88)

# window light, own work: R is soft window panes, G is soft leaves
S = 512
window = Image.new("L", (S, S), 0)
draw = ImageDraw.Draw(window)
cols, rows, margin, bar = 3, 4, 46, 13
pw = (S - 2 * margin - (cols - 1) * bar) / cols
ph = (S - 2 * margin - (rows - 1) * bar) / rows
for i in range(cols):
    for j in range(rows):
        x, y = margin + i * (pw + bar), margin + j * (ph + bar)
        draw.rectangle([x, y, x + pw, y + ph], fill=255)

leaves = Image.new("L", (S * 2, S * 2), 0)
draw = ImageDraw.Draw(leaves)


def leaf(x, y, a, s):
    t = np.linspace(0, np.pi, 14)
    half = np.stack([np.cos(t) * s, np.sin(t) * s * 0.3], 1)
    c, q = np.cos(a), np.sin(a)
    draw.polygon([(x + u * c - v * q, y + u * q + v * c) for u, v in np.concatenate([half, -half])], fill=255)


for _ in range(9):
    x, y, a = rng.uniform(-40, 500), rng.uniform(-60, 700), rng.uniform(0.1, 1.1)
    for _ in range(26):
        x += np.cos(a) * 22
        y += np.sin(a) * 22
        a += rng.normal(0, 0.12)
        for side in (-1, 1):
            aa = a + side * rng.uniform(0.5, 1.1)
            r = rng.uniform(16, 30)
            leaf(x + np.cos(aa) * r, y + np.sin(aa) * r, aa, r)

panes = gaussian_filter(np.asarray(window, np.float32), 3.2)
soft = np.asarray(leaves.resize((S, S), Image.LANCZOS), np.float32)
soft = gaussian_filter(soft, 5.5, mode="constant")
light = np.stack([panes, soft, soft * 0], -1).clip(0, 255).astype("uint8")
Image.fromarray(light).save(f"{out}/window.webp", quality=88)
