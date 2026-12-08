"""
Builds src/components/three/orcaImageData.ts: the home page's particle orca.

Shape: a hand-traced vector orca silhouette (smooth cubic Béziers) laid over the brand
artwork's proportions (content-source/orca-hero.webp), so the outline, flukes and fins are
clean. Markings (eye patch, chin, belly, flank) come from the artwork, smoothed.

Points:
  - outline: evenly spaced along the silhouette edge (small, bright: a crisp contour)
  - marking edges: evenly spaced along each white patch (sharp patches)
  - interior: a stratified grid (no clumps, no gaps), denser and whiter inside the markings
Every set is ordered so any prefix is an even subset (phones draw ~half the points).

Run:  python scripts/build-orca-points.py
"""
import base64
import random
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, "scripts")
from orca_mask import blur, load, morph  # noqa: E402
from collections import deque  # noqa: E402

OUT = "src/components/three/orcaImageData.ts"
PREVIEW = sys.argv[1] if len(sys.argv) > 1 else None
N = 13000
K = 2  # render the vector at 2× the half-res analysis grid (= full artwork resolution)


def bez(p0, p1, p2, p3, steps=40):
    t = np.linspace(0, 1, steps)[:, None]
    p0, p1, p2, p3 = map(np.array, (p0, p1, p2, p3))
    return ((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3).tolist()


def path(start, *curves):
    pts, cur = [start], start
    for c in curves:
        pts += bez(cur, *c)[1:]
        cur = c[2]
    return pts


# ── the silhouette, in half-res artwork coordinates (1000 × 434); head right, tail left ──
BODY = path(
    (872, 228),                                   # blunt snout
    ((870, 204), (848, 182), (810, 168)),         # rounded melon / forehead
    ((760, 154), (660, 146), (590, 146)),         # upper back to the dorsal fin
    ((560, 146), (520, 148), (494, 151)),
    ((460, 156), (420, 168), (390, 182)),         # back behind the fin
    ((340, 206), (290, 240), (250, 264)),         # slopes down to the tail stock
    ((210, 286), (170, 308), (140, 328)),         # upper fluke tip
    ((165, 322), (195, 312), (222, 308)),         # fluke trailing edge
    ((245, 306), (262, 312), (282, 324)),         # lower fluke lobe
    ((288, 316), (292, 313), (300, 312)),
    ((350, 318), (420, 330), (480, 338)),         # underside of the tail stock
    ((540, 344), (575, 345), (592, 345)),         # belly
    ((580, 368), (565, 398), (578, 410)),         # near pectoral fin
    ((592, 420), (628, 398), (648, 370)),
    ((658, 354), (664, 346), (690, 340)),
    ((688, 364), (700, 388), (722, 391)),         # far pectoral fin
    ((744, 393), (750, 366), (744, 338)),
    ((790, 326), (838, 296), (858, 268)),         # throat and lower jaw
    ((868, 252), (872, 240), (872, 228)),
)
DORSAL = path(
    (490, 154),
    ((497, 110), (500, 60), (503, 22)),           # leading edge rises almost straight
    ((505, 12), (514, 12), (519, 22)),            # rounded tip
    ((536, 72), (556, 120), (602, 150)),          # trailing edge, slightly concave
)
PEC_NEAR = []
PEC_FAR = []

def draw_mask():
    a, L, loc, m_img, white, marks, (W0, H0) = load()
    H, W = m_img.shape
    img = Image.new("L", (W * K, H * K), 0)
    d = ImageDraw.Draw(img)
    for poly in (BODY, DORSAL):
        d.polygon([(x * K, y * K) for x, y in poly], fill=255)
    m = np.asarray(img) > 127
    # markings: the artwork's bright patches (eye, chin/throat, saddle, flank, belly, tail),
    # smoothed into clean shapes; specks under 150 px are dropped
    wd = blur((L > 0.62).astype(np.float32), 5)
    mk = blur(((wd > 0.35) & m_img).astype(np.float32), 3) > 0.5
    mk = drop_small(mk, 150)
    mk = np.asarray(Image.fromarray((mk * 255).astype(np.uint8)).resize((W * K, H * K), Image.BILINEAR).filter(ImageFilter.GaussianBlur(3))) > 127
    marks2 = mk & m
    detail = np.asarray(Image.fromarray(np.clip(loc * 255 * 3, 0, 255).astype(np.uint8)).resize((W * K, H * K), Image.BILINEAR)).astype(np.float32) / 255
    detail = blur(detail, 3)
    lum = blur(L, 1.2)  # the artwork's own brightness, so the dots carry its light and shade
    return m, marks2, detail, lum, (W0, H0)


def drop_small(m, min_px):
    H, W = m.shape
    seen = np.zeros_like(m)
    out = np.zeros_like(m)
    for y0, x0 in zip(*np.nonzero(m)):
        if seen[y0, x0]:
            continue
        comp, q = [], deque([(y0, x0)])
        seen[y0, x0] = True
        while q:
            y, x = q.popleft()
            comp.append((y, x))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and not seen[yy, xx]:
                    seen[yy, xx] = True
                    q.append((yy, xx))
        if len(comp) >= min_px:
            ys, xs = zip(*comp)
            out[list(ys), list(xs)] = True
    return out


def depth(m):
    """Distance to the edge in px, by repeated erosion (coarse is fine)."""
    d = np.zeros(m.shape, np.float32)
    cur = m.copy()
    step = 0
    while cur.any() and step < 80:
        step += 1
        d[cur] += 1
        cur = morph(cur, 5, "min")
    return d * 2


def edge_pixels(m):
    return np.argwhere(m & ~morph(m, 3, "min"))


def poisson(points, r, rng):
    """Greedy blue-noise thinning: keep a point only if no kept point is within r."""
    order = list(range(len(points)))
    rng.shuffle(order)
    cell = r / 1.4142
    grid = {}
    kept = []
    for i in order:
        y, x = points[i]
        gx, gy = int(x / cell), int(y / cell)
        ok = True
        for yy in range(gy - 2, gy + 3):
            for xx in range(gx - 2, gx + 3):
                j = grid.get((xx, yy))
                if j is not None:
                    py, px = points[j]
                    if (px - x) ** 2 + (py - y) ** 2 < r * r:
                        ok = False
                        break
            if not ok:
                break
        if ok:
            grid[(gx, gy)] = i
            kept.append(i)
    return points[kept]


def even_prefix(points, rng):
    """Reorder so the first half is itself evenly spread (a coarser Poisson subset)."""
    if len(points) < 4:
        return points
    # estimate spacing from the set's own density, then pick a ~half subset at √2× / 2× it
    span = np.ptp(points, axis=0).sum()
    for f in (1.9, 1.6, 1.4):
        r = f * np.sqrt(span * span / len(points)) * 0.25
        first = poisson(points, r, rng)
        if len(first) >= len(points) * 0.4:
            break
    key = {tuple(p) for p in first.tolist()}
    rest = np.array([p for p in points.tolist() if tuple(p) not in key]).reshape(-1, 2)
    return np.concatenate([first, rest])


def fit_count(gen, want, lo, hi):
    """Binary-search a spacing so gen(spacing) returns about `want` points."""
    for _ in range(18):
        mid = (lo + hi) / 2
        n = len(gen(mid))
        if n > want:
            lo = mid
        else:
            hi = mid
    return gen(hi)


def main():
    rng = random.Random(11)
    m, marks, detail, lum, (W0, H0) = draw_mask()

    def art(yi, xi):
        """artwork brightness (0–1, stretched) at mask-grid pixels"""
        v = lum[np.clip(yi // K, 0, lum.shape[0] - 1), np.clip(xi // K, 0, lum.shape[1] - 1)]
        return np.clip((v - 0.18) / 0.5, 0, 1)
    H, W = m.shape
    dep = depth(m)

    # 1) outline (~16%): crisp contour, finer dots
    edge = edge_pixels(m).astype(np.float32)
    outline = fit_count(lambda r: poisson(edge, r, random.Random(1)), int(N * 0.16), 1.0, 40.0)
    # 2) marking edges (~9%)
    medge = edge_pixels(marks).astype(np.float32)
    mark_edge = fit_count(lambda r: poisson(medge, r, random.Random(2)), int(N * 0.035), 1.0, 40.0)
    # 3) interior: stratified grid, denser inside markings, gently following the art's texture
    nrng = np.random.default_rng(5)
    want_in = N - len(outline) - len(mark_edge)

    def interior(g):
        ys = np.arange(g / 2, H, g)
        xs = np.arange(g / 2, W, g)
        gy, gx = np.meshgrid(ys, xs, indexing="ij")
        jy = gy + (np.random.default_rng(9).random(gy.shape) - 0.5) * g * 0.8
        jx = gx + (np.random.default_rng(10).random(gx.shape) - 0.5) * g * 0.8
        yi = np.clip(jy.astype(int), 0, H - 1)
        xi = np.clip(jx.astype(int), 0, W - 1)
        inside = m[yi, xi] & (dep[yi, xi] > 3)
        mk = marks[yi, xi]
        # density follows the artwork: packed in its bright patches, airier in the dark body
        keep_p = np.where(mk, 1.0, 0.35 + 0.65 * art(yi, xi))
        keep = inside & (np.random.default_rng(12).random(gy.shape) < keep_p)
        # checkerboard order: the first half of the cells is an even subset
        cb = ((np.arange(len(ys))[:, None] + np.arange(len(xs))[None, :]) % 2)[keep]
        pts = np.stack([jy[keep], jx[keep]], 1)
        return pts[np.argsort(cb, kind="stable")]

    # 4) a faint trail of particles streaming off the tail (as in the artwork)
    n_spray = int(N * 0.022)
    sr = np.random.default_rng(21)
    t = sr.random(n_spray) ** 1.4                       # thins out along the trail
    sx = (128 - t * 125) * K + sr.normal(0, 6, n_spray) * K
    sy = (334 - t * 10) * K + sr.normal(0, 1, n_spray) * (4 + 34 * t) * K
    spray = np.stack([sy, sx], 1)
    spray = spray[(spray[:, 1] > 0) & ~m[np.clip(spray[:, 0].astype(int), 0, H - 1), np.clip(spray[:, 1].astype(int), 0, W - 1)]]
    want_in -= len(spray)
    inner = fit_count(interior, want_in, 2.0, 40.0)[:want_in]

    outline = even_prefix(outline, rng)
    mark_edge = even_prefix(mark_edge, rng)

    def attrs(pts, kind):
        yi = np.clip(pts[:, 0].astype(int), 0, H - 1)
        xi = np.clip(pts[:, 1].astype(int), 0, W - 1)
        mk = marks[yi, xi]
        r = np.random.default_rng(len(pts)).random(len(pts))
        if kind == "outline":
            # the glowing rim: bright, a touch finer than the body dots
            tone = np.where(mk, 1.0, 0.78)
            scale = np.full(len(pts), 0.7)
        elif kind == "mark":
            tone = np.full(len(pts), 1.0)
            scale = np.full(len(pts), 0.8)
        elif kind == "spray":
            tone = 0.2 + 0.3 * r
            scale = 0.4 + 0.25 * r
        else:
            rim = np.clip(1 - dep[yi, xi] / 22, 0, 1)  # brighter toward the edge
            lit = art(yi, xi)
            body = 0.06 + 0.22 * r + 0.25 * rim + 0.45 * lit
            tone = np.where(mk, 0.72 + 0.28 * np.maximum(r, lit), np.clip(body, 0, 0.8))
            scale = np.where(mk, 0.85 + 0.2 * r, 0.7 + 0.3 * r)
        dp = np.clip(dep[yi, xi] / max(dep.max(), 1), 0, 1) if kind != "spray" else np.zeros(len(pts))
        return tone, scale, dp

    # interleave the sets so any prefix carries outline, marks and fill in proportion
    sets = [(outline, "outline"), (mark_edge, "mark"), (inner, "inner"), (spray, "spray")]
    halves = []
    for h in (0, 1):
        part = []
        for pts, kind in sets:
            n = len(pts) // 2
            sl = pts[:n] if h == 0 else pts[n:]
            t, s, dp = attrs(sl, kind)
            part.append(np.column_stack([sl[:, 1], sl[:, 0], t, s, dp]))
        part = np.concatenate(part)
        nrng.shuffle(part)
        halves.append(part)
    allp = np.concatenate(halves)[:N]
    n = len(allp)

    X = np.round(allp[:, 0] * 30 / K * 2).astype(np.uint16)  # → full-res px × 30
    Y = np.round(allp[:, 1] * 30 / K * 2).astype(np.uint16)
    T = np.round(np.clip(allp[:, 2], 0, 1) * 255).astype(np.uint8)
    S = np.round(np.clip(allp[:, 3], 0, 1) * 255).astype(np.uint8)  # sizes are 0–1 (uint8)
    D = np.round(allp[:, 4] * 255).astype(np.uint8)
    b64 = base64.b64encode(X.tobytes() + Y.tobytes() + T.tobytes() + S.tobytes() + D.tobytes()).decode()

    ys, xs = np.nonzero(m)
    bbox = [int(xs.min() / K * 2), int(ys.min() / K * 2), int(xs.max() / K * 2), int(ys.max() / K * 2)]
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(
            "/**\n"
            " * The home page's particle orca, generated by scripts/build-orca-points.py (do not edit).\n"
            " * A vector orca silhouette traced over the brand artwork (content-source/orca-hero.webp),\n"
            " * sampled as: an evenly spaced outline (fine dots), crisp marking edges, and a stratified\n"
            " * interior. Any prefix is an even subset, so phones can draw fewer points.\n"
            f" * Layout: {n} × uint16 x, {n} × uint16 y (artwork px × 30), then {n} × uint8 each of\n"
            " * tone (whiteness), scale (dot size) and depth (distance from the edge).\n"
            " */\n"
            f"export const ORCA_IMG = {{ count: {n}, width: {W0}, height: {H0}, bbox: [{', '.join(map(str, bbox))}] as const }};\n"
            f'export const ORCA_IMG_DATA = "{b64}";\n'
        )
    print("points", n, "outline", len(outline), "marks", len(mark_edge), "inner", len(inner), "bbox", bbox, "b64", len(b64))

    if PREVIEW:
        for count, name in ((n, ""), (n // 2, "-half")):
            pv = Image.new("RGB", (W0 // 2, H0 // 2), (3, 17, 28))
            dr = ImageDraw.Draw(pv)
            for x, y, t, s, _ in allp[:count]:
                X2, Y2 = x / K, y / K
                r = 0.55 + 0.6 * s
                c = (int(60 + 190 * t), int(200 + 55 * t), 255)
                dr.ellipse([X2 - r, Y2 - r, X2 + r, Y2 + r], fill=c)
            pv.save(PREVIEW.replace(".png", f"{name}.png"))


if __name__ == "__main__":
    main()
