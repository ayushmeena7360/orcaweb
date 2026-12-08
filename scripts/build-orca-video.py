"""
Builds the hero orca video from the reference clip (the swimming orca the brand chose).

The clip's water is removed so only the orca, its glow and the particle ribbons remain, on
black: the site shows it with mix-blend-mode: screen, so black is see-through and the orca
glows over the site's own ocean.
  1. frames are decoded with ffmpeg (pip install imageio-ffmpeg)
  2. an empty-water "plate" = each pixel's 12th-percentile over the clip (the orca keeps moving),
     blurred so its faint ghost in the middle disappears
  3. each frame is masked by how much brighter it is than the plate (original colours kept)
     and faded out toward the frame edges
  4. the glow is toned down: a luminance curve drops the soft halo toward black (see-through
     under screen blending) while the orca's bright dots stay crisp
  5. seamless loop over the level glide (the clip's first ~4.2 s; after that the orca turns and
     climbs and never comes back to the same pose): the glide's last 1.5 s morph into its first
     1.5 s. Optical flow (OpenCV) carries the orca from one pose into the other, so it never
     doubles up, jumps or stops
Outputs: public/brand/orca-swim.mp4 (1280×720), orca-swim-mobile.mp4 (854×480), orca-swim-poster.jpg

Run: python scripts/build-orca-video.py path/to/clip.mp4   (pip install imageio-ffmpeg opencv-python-headless)
"""
import glob, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter
import cv2
import imageio_ffmpeg

FF = imageio_ffmpeg.get_ffmpeg_exe()
SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else "public/brand"
tmp = tempfile.mkdtemp()
subprocess.run([FF, "-loglevel", "error", "-i", SRC, f"{tmp}/%04d.png"], check=True)
files = sorted(glob.glob(f"{tmp}/*.png"))
H, W = np.asarray(Image.open(files[0])).shape[:2]
LUM = np.array([0.2126, 0.7152, 0.0722], np.float32)

plate = np.zeros((H, W, 3), np.uint8)
for y in range(0, H, 40):
    stack = np.stack([np.asarray(Image.open(f))[y:y + 40] for f in files])
    plate[y:y + 40] = np.percentile(stack, 12, axis=0).astype(np.uint8)
plate = np.asarray(Image.fromarray(plate).filter(ImageFilter.GaussianBlur(30))).astype(np.float32)
Lp = plate @ LUM

yy, xx = np.mgrid[0:H, 0:W]
ramp = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1)
edge = (ramp(xx, 0, 90) * ramp(W - xx, 0, 90) * ramp(yy, 0, 60) * ramp(H - yy, 0, 60))[..., None]


def cut(f):
    a = np.asarray(Image.open(f)).astype(np.float32)
    m = np.clip(((a @ LUM) - Lp - 8) / 34, 0, 1) ** 0.85  # brighter than the empty water
    a = np.clip(a * m[..., None] * 1.08 * edge, 0, 255) / 255
    # less glow: lift the black point and steepen the curve, keeping each pixel's colour
    L = a @ LUM
    f = np.clip((L - 0.28) / 0.72, 0, 1) ** 1.5 * 1.2
    return (np.clip(a * (f / np.maximum(L, 1e-4))[..., None], 0, 1) * 255).astype(np.uint8)


S0, E0, T = 0, 100, 36  # loop over frames [S0, E0) with a T-frame (1.5 s) morph
F = [cut(f) for f in files[S0:E0]]
N = len(F)
gy, gx = np.mgrid[0:H, 0:W].astype(np.float32)


def gray(img):
    g = cv2.cvtColor(cv2.resize(img, (W // 2, H // 2)), cv2.COLOR_RGB2GRAY)
    return cv2.GaussianBlur(g, (0, 0), 3)  # pose, not the individual sparkles


# the orca drifts (and grows a little, swimming closer) while it glides; cancel that gradually so
# the loop's end sits exactly where its start does: it then holds its place and just swims
def align(a, b):
    # affine that maps frame a's orca onto frame b's (full-res pixels)
    m = np.eye(2, 3, dtype=np.float32)
    crit = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6)
    _, m = cv2.findTransformECC(np.float32(gray(b)), np.float32(gray(a)), m, cv2.MOTION_AFFINE, crit, None, 5)
    m[:, 2] *= 2
    return m


L0 = N - T
A = np.mean([align(F[N - T + k], F[k]) for k in range(0, T, 6)], axis=0)  # end → start
I = np.eye(2, 3, dtype=np.float32)
print("end->start alignment:", A.round(3).tolist())
# the correction ramps evenly across the clip, centred on its middle so the orca keeps its
# natural size and angle on average (each frame and its loop partner still differ by exactly A)
F = [cv2.warpAffine(f, np.float32(I + (A - I) * ((i - N / 2) / L0)), (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)
     for i, f in enumerate(F)]


def flow(a, b):
    fl = cv2.calcOpticalFlowFarneback(gray(a), gray(b), None, 0.5, 5, 41, 5, 7, 1.5, 0)
    fl = cv2.GaussianBlur(fl, (0, 0), 6)
    return cv2.resize(fl, (W, H)) * 2


def warp(img, fl, t):
    return cv2.remap(img, gx - fl[..., 0] * t, gy - fl[..., 1] * t, cv2.INTER_LINEAR)


def morph(k):
    # F[N-T+k] (the clip's end) flows into F[k] (its start)
    A, B = F[N - T + k], F[k]
    t = (k + 1) / (T + 1)
    t = t * t * (3 - 2 * t)
    a = warp(A, flow(A, B), t).astype(np.float32)
    b = warp(B, flow(B, A), 1 - t).astype(np.float32)
    return (a * (1 - t) + b * t).astype(np.uint8)


# the loop: F[T] … F[N-T-1], then the morph, which lands on F[T-1] and wraps to F[T]
SEQ = [F[i] for i in range(T, N - T)] + [morph(k) for k in range(T)]
M = len(SEQ)


def frame(i):
    return SEQ[i]


def enc(name, w, h, crf):
    p = subprocess.Popen([FF, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "24", "-i", "-",
                          "-vf", f"scale={w}:{h}:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf),
                          "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", os.path.join(OUT, name)], stdin=subprocess.PIPE)
    for i in range(M):
        p.stdin.write(frame(i).tobytes())
    p.stdin.close()
    p.wait()


enc("orca-swim.mp4", 1280, 720, 26)
enc("orca-swim-mobile.mp4", 854, 480, 28)
Image.fromarray(frame(0)).resize((960, 540)).save(os.path.join(OUT, "orca-swim-poster.jpg"), quality=80)
print("done:", M, "frames")
