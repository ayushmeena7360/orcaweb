"""Shared: clean whale silhouette + marking masks from content-source/orca-hero.webp."""
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

SRC = "content-source/orca-hero.webp"
S = 2  # work at half resolution


def blur(a, r):
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255


def morph(m, size, op):
    im = Image.fromarray((m * 255).astype(np.uint8))
    f = ImageFilter.MaxFilter(size) if op == "max" else ImageFilter.MinFilter(size)
    return np.asarray(im.filter(f)) > 127


def largest(m):
    H, W = m.shape
    lab = np.zeros(m.shape, np.int32)
    best, best_n, cur = 0, 0, 0
    for y0, x0 in zip(*np.nonzero(m)):
        if lab[y0, x0]:
            continue
        cur += 1
        q = deque([(y0, x0)]); lab[y0, x0] = cur; n = 0
        while q:
            y, x = q.popleft(); n += 1
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = cur; q.append((yy, xx))
        if n > best_n:
            best, best_n = cur, n
    return lab == best


def fill_holes(m):
    outside = largest_border(~m)
    return ~outside


def largest_border(m):
    H, W = m.shape
    seen = np.zeros_like(m)
    q = deque()
    for x in range(W):
        for y in (0, H - 1):
            if m[y, x] and not seen[y, x]:
                seen[y, x] = True; q.append((y, x))
    for y in range(H):
        for x in (0, W - 1):
            if m[y, x] and not seen[y, x]:
                seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and not seen[yy, xx]:
                seen[yy, xx] = True; q.append((yy, xx))
    return seen


def load():
    im = Image.open(SRC).convert("RGB")
    W0, H0 = im.size
    im = im.resize((W0 // S, H0 // S), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    L = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    loc = np.clip(L - blur(L, 12), 0, None)
    H, W = L.shape
    xx = np.arange(W)[None, :]
    # body: where the dot texture is dense; the watermark/bubbles fall away below
    dens = blur((loc > 0.04).astype(np.float32), 7)
    m = (dens > 0.2) & (xx > 95) & (xx < 885)
    m = morph(morph(m, 9, "min"), 9, "max")       # open: drop thin motion streaks
    m = morph(morph(m, 11, "max"), 11, "min")     # close: bridge dot gaps
    m = fill_holes(largest(m))
    m = blur(m.astype(np.float32), 3.5) > 0.5     # smooth, intentional curves
    m = fill_holes(largest(m))
    # white markings: bright, low-saturation areas, smoothed into clean patches
    white = blur(np.clip((a[..., 0] - 0.45) / 0.4, 0, 1), 4)
    marks = (blur((white > 0.45).astype(np.float32), 2.5) > 0.5) & morph(m, 7, "min")
    return a, L, loc, m, white, marks, (W0, H0)
