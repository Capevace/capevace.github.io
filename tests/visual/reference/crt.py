"""Apply the CRT bulge as designed to a flat scene screenshot, then put the
top layer (Macintosh, grain, page UI) over it. Same maths as the WebGL pass
in components/scene/SceneGL.ts and the old SVG filter in components/Crt.tsx:
feDisplacementMap with the 256×256 bulge map stretched over the screen,
scale 0.12 of the width (x) and height (y), red ×1.09, blue ×0.91, then
saturate(1.18).

usage: crt.py scene.png top.png out.png"""
import sys
import numpy as np
from PIL import Image

def bulge_map(size=256, strength=0.42):
    i = np.arange(size) / (size - 1) * 2 - 1
    nx, ny = np.meshgrid(i, i)
    r2 = nx * nx + ny * ny
    r = np.round(np.clip(0.5 - nx * r2 * strength / 2, 0, 1) * 255) / 255
    g = np.round(np.clip(0.5 - ny * r2 * strength / 2, 0, 1) * 255) / 255
    return np.stack([r, g], -1)

def bilinear(img, x, y):
    """sample img (H, W, C) at pixel-centre coordinates x, y (texel units), clamped"""
    h, w = img.shape[:2]
    x = np.clip(x, 0, w - 1); y = np.clip(y, 0, h - 1)
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int)
    x1 = np.minimum(x0 + 1, w - 1); y1 = np.minimum(y0 + 1, h - 1)
    fx = (x - x0)[..., None]; fy = (y - y0)[..., None]
    a = img[y0, x0] * (1 - fx) + img[y0, x1] * fx
    b = img[y1, x0] * (1 - fx) + img[y1, x1] * fx
    return a * (1 - fy) + b * fy

scene = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(np.float64) / 255
top = np.asarray(Image.open(sys.argv[2]).convert("RGBA")).astype(np.float64) / 255
H, W = scene.shape[:2]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
u = (xx + 0.5) / W
v = (yy + 0.5) / H
m = bilinear(bulge_map(), u * 256 - 0.5, v * 256 - 0.5) - 0.5
dx = m[..., 0] * 0.12
dy = m[..., 1] * 0.12
out = np.zeros_like(scene)
for c, k in ((0, 1.09), (1, 1.0), (2, 0.91)):
    out[..., c] = bilinear(scene[..., c:c + 1], (u + dx * k) * W - 0.5, (v + dy * k) * H - 0.5)[..., 0]
s = 1.18
M = np.array([[0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
              [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
              [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s]])
out = np.clip(np.einsum("ij,hwj->hwi", M, out), 0, 1)
a = top[..., 3:4]
out = top[..., :3] * a + out * (1 - a)  # PNG alpha is straight
Image.fromarray(np.round(out * 255).astype(np.uint8)).save(sys.argv[3])
