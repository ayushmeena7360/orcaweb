"""
Builds the hero orca video from a reference clip of a full swimming manoeuvre (the orca glides,
climbs, rolls through a vertical loop and comes back level, trailing a glowing ribbon) and makes
it loop seamlessly.

  1. frames are decoded with ffmpeg
  2. the clip's water is removed: an empty-water "plate" (each pixel's 12th percentile over the
     clip, blurred) is subtracted and every frame is masked by how much brighter it is than the
     plate. Anything that never moves (the corner watermark, the light shafts) is part of the
     plate and drops out. Shown with mix-blend-mode: screen, the black is see-through.
  3. the glow is toned down (luminance curve), the orca's dots stay crisp
  4. seamless loop:
     - the end of the clip is searched for the frame whose pose (and motion) best matches the
       start: the loop runs from start frame i to end frame j
     - the orca's leftover offset between those two poses (position / size / angle) is removed
       gradually across the whole loop, so frame j lands exactly where frame i is
     - the last T frames past j are morphed into the first T frames from i with optical flow
       (the orca moves from one pose into the other, it never doubles up), and the ribbon that
       is still trailing at the end dissolves over that stretch
Outputs: public/brand/orca-swim.mp4 (1280×720), orca-swim-mobile.mp4 (854×480), orca-swim-poster.jpg

Run: python scripts/build-orca-loop.py path/to/clip.mp4
     (pip install imageio-ffmpeg opencv-python-headless)
"""
import glob
import os
import subprocess
import sys
import tempfile

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageFilter

FF = imageio_ffmpeg.get_ffmpeg_exe()
SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else "public/brand"
T = 20  # frames in the seam morph (≈ 0.8 s at 24 fps)

tmp = tempfile.mkdtemp()
subprocess.run([FF, "-loglevel", "error", "-i", SRC, f"{tmp}/%04d.png"], check=True)
files = sorted(glob.glob(f"{tmp}/*.png"))
n = len(files)
H, W = np.asarray(Image.open(files[0])).shape[:2]
LUM = np.array([0.2126, 0.7152, 0.0722], np.float32)
print(f"{n} frames {W}x{H}")

# ---- 2. the empty-water plate ----
plate = np.zeros((H, W, 3), np.uint8)
for y in range(0, H, 24):
    stack = np.stack([np.asarray(Image.open(f).convert("RGB"))[y:y + 24] for f in files])
    plate[y:y + 24] = np.percentile(stack, 12, axis=0).astype(np.uint8)
Lraw = plate.astype(np.float32) @ LUM
plate = np.asarray(Image.fromarray(plate).filter(ImageFilter.GaussianBlur(30))).astype(np.float32)
Lp = plate @ LUM

yy, xx = np.mgrid[0:H, 0:W]
ramp = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1)
edge = (ramp(xx, 0, 90) * ramp(W - xx, 0, 90) * ramp(yy, 0, 60) * ramp(H - yy, 0, 60))[..., None]
# the clip's corner watermark (a small static sparkle, ~48 px at (1160, 598) in 1280×720) is too
# small for the blurred plate. Around it the plate is used unblurred (a little brighter, to take
# its halo too), so the sparkle drops out while the orca still shows when it swims across
WM = (1160 * W / 1280, 598 * H / 720, 70 * W / 1280)
wl = 1 - ramp(np.hypot(xx - WM[0], yy - WM[1]), WM[2], WM[2] * 1.5)
Lp = Lp * (1 - wl) + np.maximum(Lp, Lraw * 1.15 + 4) * wl


# near its end the clip also has a second, moving copy of that sparkle: it is found in each frame by
# matching the corner one as a template and cut out wherever it shows (away from the corner)
_g0 = cv2.cvtColor(np.asarray(Image.open(files[0]).convert("RGB")), cv2.COLOR_RGB2GRAY)
TPL = _g0[int(WM[1]) - 30:int(WM[1]) + 18, int(WM[0]) - 28:int(WM[0]) + 20].copy()  # ~48 px around the star
TH, TW = TPL.shape


def sparkle_hole(a):
    g = cv2.cvtColor(a.astype(np.uint8), cv2.COLOR_RGB2GRAY)
    r = cv2.matchTemplate(g, TPL, cv2.TM_CCOEFF_NORMED)
    hole = np.ones((H, W), np.float32)
    for _ in range(3):  # at most a few copies
        _, sc, _, (x, y) = cv2.minMaxLoc(r)
        if sc < 0.76:  # real copies score ≥ 0.77; the best false match in the clip is 0.73
            break
        cx, cy = x + TW / 2, y + TH / 2
        r[max(0, y - TH):y + TH, max(0, x - TW):x + TW] = -1
        if np.hypot(cx - WM[0], cy - WM[1]) < 30:
            continue  # the corner one is handled by the plate
        hole *= ramp(np.hypot(xx - cx, yy - cy), 22, 34)
    return hole


def cut(f):
    a = np.asarray(Image.open(f).convert("RGB")).astype(np.float32)
    m = np.clip(((a @ LUM) - Lp - 8) / 34, 0, 1) ** 0.85  # brighter than the empty water
    m = m * sparkle_hole(a)
    a = np.clip(a * m[..., None] * 1.08 * edge, 0, 255) / 255
    # ---- 3. less glow: lift the black point, steepen the curve, keep each pixel's colour ----
    L = a @ LUM
    g = np.clip((L - 0.28) / 0.72, 0, 1) ** 1.5 * 1.2
    return (np.clip(a * (g / np.maximum(L, 1e-4))[..., None], 0, 1) * 255).astype(np.uint8)


F = [cut(f) for f in files]


def gray(img):
    g = cv2.cvtColor(cv2.resize(img, (W // 2, H // 2)), cv2.COLOR_RGB2GRAY)
    return np.float32(cv2.GaussianBlur(g, (0, 0), 3))  # the pose, not the individual sparkles


GR = [gray(f) for f in F]
CRIT = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6)


CRIT_FAST = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 40, 1e-4)  # for the loop-point search


def align(a, b, crit=CRIT):
    """affine (full-res px) that maps frame a's orca onto frame b's (use with WARP_INVERSE_MAP)"""
    m = np.eye(2, 3, dtype=np.float32)
    try:
        _, m = cv2.findTransformECC(GR[b], GR[a], m, cv2.MOTION_AFFINE, crit, None, 5)
    except cv2.error:
        return None
    m[:, 2] *= 2
    return m


def residual(a, b, m):
    mm = m.copy()
    mm[:, 2] /= 2
    wa = cv2.warpAffine(GR[a], mm, (W // 2, H // 2), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
    return float(np.abs(wa - GR[b]).mean())


# ---- 4a. best loop points: start i near the beginning, end j near the end (room for T after j) ----
best = None
for i in range(0, 24):
    for j in range(n - T - 34, n - T):
        m = align(j, i, CRIT_FAST)
        if m is None:
            continue
        # how far the pose is off, plus how far the motion is off (frames two later)
        m2 = align(j + 2, i + 2, CRIT_FAST)
        if m2 is None:
            continue
        shift = float(np.abs(m - np.eye(2, 3)).sum())  # prefer a small correction
        s = residual(j, i, m) + residual(j + 2, i + 2, m2) + 0.02 * shift
        if best is None or s < best[0]:
            best = (s, i, j)
_, I0, J0 = best
print(f"loop: frames {I0} -> {J0} ({(J0 - I0) / 24:.2f} s), score {best[0]:.3f}")

# ---- 4b. remove the end → start offset gradually across the loop ----
A = np.mean([align(J0 + k, I0 + k) for k in range(0, T, 4)], axis=0)  # end → start
EYE = np.eye(2, 3, dtype=np.float32)
print("end->start alignment:", A.round(3).tolist())


def placed(idx):
    s = (idx - I0) / (J0 - I0)  # 0 at the start frame, 1 at the end frame
    return cv2.warpAffine(F[idx], np.float32(EYE + (A - EYE) * s), (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)


gy, gx = np.mgrid[0:H, 0:W].astype(np.float32)


def flow(a, b):
    fl = cv2.calcOpticalFlowFarneback(gray(a), gray(b), None, 0.5, 5, 41, 5, 7, 1.5, 0)
    fl = cv2.GaussianBlur(fl, (0, 0), 6)
    return cv2.resize(fl, (W, H)) * 2


def warp(img, fl, t):
    return cv2.remap(img, gx - fl[..., 0] * t, gy - fl[..., 1] * t, cv2.INTER_LINEAR)


def morph(k):
    # the clip just past the end (J0+k) flows into the clip just past the start (I0+k)
    a, b = placed(J0 + k), placed(I0 + k)
    t = (k + 1) / (T + 1)
    t = t * t * (3 - 2 * t)
    wa = warp(a, flow(a, b), t).astype(np.float32)
    wb = warp(b, flow(b, a), 1 - t).astype(np.float32)
    return (wa * (1 - t) + wb * t).astype(np.uint8)


# the loop: the morph (lands on I0+T-1), then I0+T … J0-1, which wraps back to the morph (≈ J0)
SEQ = [morph(k) for k in range(T)] + [placed(i) for i in range(I0 + T, J0)]
M = len(SEQ)


def enc(name, w, h, crf):
    p = subprocess.Popen([FF, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "24", "-i", "-",
                          "-vf", f"scale={w}:{h}:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf),
                          "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", os.path.join(OUT, name)], stdin=subprocess.PIPE)
    for f in SEQ:
        p.stdin.write(f.tobytes())
    p.stdin.close()
    p.wait()


enc("orca-swim.mp4", 1280, 720, 27)
enc("orca-swim-mobile.mp4", 854, 480, 29)
# poster: a frame with the orca level (the first frames after the seam)
Image.fromarray(SEQ[T]).resize((960, 540)).save(os.path.join(OUT, "orca-swim-poster.jpg"), quality=80)
for f in ("orca-swim.mp4", "orca-swim-mobile.mp4"):
    print(f, round(os.path.getsize(os.path.join(OUT, f)) / 1024), "KB")
print("done:", M, "frames", f"({M / 24:.2f} s)")
