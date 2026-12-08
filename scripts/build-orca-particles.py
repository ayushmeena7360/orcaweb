"""
Builds the hero orca's particle set from the reference artwork (public/brand/orca-hero.webp).

The artwork is itself drawn as glowing dots, so instead of tracing an outline the script finds
those dots (local brightness peaks that stand out from the haze around them) and records each
one's position, colour and size. Large saturated areas (the white eye / chin / flank patches)
are filled with extra dots at an even spacing, and a few hundred big, very faint "glow" sprites
recreate the soft halo around the body. Nothing is added along the outline, so there is no rim.

Output: public/brand/orca-particles.bin, 10 bytes per particle, little-endian:
  x u16 (artwork px × 32), y u16 (artwork px × 32, y down), r u8, g u8, b u8,
  size u8 (artwork px × 16), kind u8 (0 = dot, 1 = glow), pad u8
Particles are shuffled, so any prefix is an even subsample (phones draw fewer).

Run: python scripts/build-orca-particles.py [preview.png]
"""

import sys

import numpy as np
from PIL import Image, ImageFilter

SRC = "public/brand/orca-hero.webp"
OUT = "public/brand/orca-particles.bin"
rng = np.random.default_rng(7)

im = Image.open(SRC).convert("RGB")
W, H = im.size
rgb = np.asarray(im).astype(np.float32) / 255
L = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
L8 = Image.fromarray((L * 255).astype(np.uint8))
mx = np.asarray(L8.filter(ImageFilter.MaxFilter(3))).astype(np.float32) / 255
bg = np.asarray(L8.filter(ImageFilter.GaussianBlur(6))).astype(np.float32) / 255
halo = np.asarray(L8.filter(ImageFilter.GaussianBlur(28))).astype(np.float32) / 255

# keep the artwork's frame edges out (vignette / light shafts live there)
yy, xx = np.mgrid[0:H, 0:W]
inside = (xx > 40) & (xx < W - 40) & (yy > 20) & (yy < H - 20)
# ...and keep only the whale (plus the spray off its tail): where bright dots are dense. This
# drops the background constellation lines and stray bubbles of the artwork.
dense = Image.fromarray(((L > 0.3) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(18))
inside &= np.asarray(dense).astype(np.float32) / 255 > 0.1
# ...and stay on the body itself (its dot-density silhouette, grown a little) or the spray
# behind the flukes: the artwork's thin constellation lines near the fin and back fall away
sys.path.insert(0, "scripts")
from orca_mask import load as _load_mask  # noqa: E402
_m = _load_mask()[3]
body = Image.fromarray((_m * 255).astype(np.uint8)).resize((W, H), Image.NEAREST).filter(ImageFilter.MaxFilter(25))
inside &= (np.asarray(body) > 0) | ((xx < 330) & (yy > 520) & (yy < 760))

# 1) the drawn dots: local peaks above the haze
peak = (L >= mx - 1e-6) & (L > 0.16) & (L - bg > 0.02) & inside
ys, xs = np.nonzero(peak)
# plateaus give several neighbouring peaks: keep one per 2 px cell
cell = (ys // 2) * (W // 2 + 1) + xs // 2
_, first = np.unique(cell, return_index=True)
ys, xs = ys[first], xs[first]

# 2) fill saturated patches evenly (a peak finder sees a flat white area as one dot)
taken = np.zeros((H, W), bool)
taken[ys, xs] = True
near = np.asarray(Image.fromarray(taken.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(7))) > 0
gy, gx = np.mgrid[2:H:3, 2:W:3]
gy = (gy + rng.integers(-1, 2, gy.shape)).clip(0, H - 1)
gx = (gx + rng.integers(-1, 2, gx.shape)).clip(0, W - 1)
fill = (L[gy, gx] > 0.5) & ~near[gy, gx] & inside[gy, gx]
ys = np.concatenate([ys, gy[fill]])
xs = np.concatenate([xs, gx[fill]])

col = np.clip(rgb[ys, xs] * 1.12, 0, 1)
lum = L[ys, xs]
# brighter dots are drawn larger, like the artwork
size = 1.6 + 3.2 * np.clip((lum - 0.2) / 0.7, 0, 1) ** 1.3
# sub-pixel jitter so the grid never shows
fx = xs + rng.uniform(-0.5, 0.5, xs.shape)
fy = ys + rng.uniform(-0.5, 0.5, ys.shape)
kind = np.zeros(xs.shape, np.uint8)

# 3) glow: big faint sprites where the halo is bright
gy2, gx2 = np.mgrid[8:H:16, 8:W:16]
hv = halo[gy2, gx2]
keep = (hv > 0.17) & inside[gy2, gx2]
gy2, gx2, hv = gy2[keep], gx2[keep], hv[keep]
gcol = np.stack([np.full(hv.shape, 0.35), np.full(hv.shape, 0.8), np.full(hv.shape, 1.0)], -1) * np.clip((hv - 0.15) * 2.8, 0.15, 1)[:, None]
fx = np.concatenate([fx, gx2 + rng.uniform(-8, 8, gx2.shape)])
fy = np.concatenate([fy, gy2 + rng.uniform(-8, 8, gy2.shape)])
col = np.concatenate([col, gcol])
size = np.concatenate([size, np.full(hv.shape, 15.9)])
kind = np.concatenate([kind, np.ones(hv.shape, np.uint8)])

n = len(fx)
order = rng.permutation(n)
rec = np.zeros(n, dtype=[("x", "<u2"), ("y", "<u2"), ("r", "u1"), ("g", "u1"), ("b", "u1"), ("s", "u1"), ("k", "u1"), ("p", "u1")])
rec["x"] = np.clip(fx[order] * 32, 0, 65535)
rec["y"] = np.clip(fy[order] * 32, 0, 65535)
c8 = np.clip(col[order] * 255, 0, 255).astype(np.uint8)
rec["r"], rec["g"], rec["b"] = c8[:, 0], c8[:, 1], c8[:, 2]
rec["s"] = np.clip(size[order] * 16, 0, 255)
rec["k"] = kind[order]
rec.tofile(OUT)
print(f"{n} particles ({int((kind == 0).sum())} dots, {int(kind.sum())} glow) -> {OUT}, {rec.nbytes / 1024:.0f} KB")

if len(sys.argv) > 1:
    # preview: splat the dots on black at full size
    out = np.zeros((H, W, 3), np.float32)
    d = kind == 0
    for x, y, c, s in zip(fx[d], fy[d], col[d], size[d]):
        r = max(1, int(s / 2))
        x0, y0 = int(x), int(y)
        out[max(0, y0 - r + 1):y0 + r, max(0, x0 - r + 1):x0 + r] += c
    Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).resize((1400, 608)).save(sys.argv[1])
