"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

/**
 * The hero orca: the brand's swimming-orca clip, with its water cut away and its glow toned down
 * (scripts/build-orca-loop.py), looped seamlessly so the orca never stops swimming. Shown with
 * mix-blend-mode: screen, the black drops out and the orca swims in the site's own ocean.
 *
 * It lives in a fixed layer behind the page. It sits in the hero band ([data-morph="hero"]) and,
 * as the reader scrolls, glides down to the right and keeps swimming beside the copy (dimmed),
 * then fades out once the services stage ([data-morph-zone="services"]) arrives.
 *
 * Hover: the clip is drawn through a small WebGL shader so the orca reacts to the cursor (or a
 * finger) like the particle orca did: its dots are pushed away from the pointer, ripple and
 * jitter, harder the faster the pointer moves, and settle back when it rests or leaves. The
 * plain <video> stays underneath, so without WebGL (or with reduced motion) it simply plays.
 */
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const MQ = "(max-width: 767px)";
// bump when the clip is rebuilt (scripts/build-orca-loop.py) so browsers and CDNs fetch the new one
const CLIP_V = 2;
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(MQ);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const noop = () => () => {};

const VERT = `
attribute vec2 p;
varying vec2 uv;
void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision mediump float;
uniform sampler2D tex;
uniform vec2 m;      // pointer in uv (y up)
uniform float k;     // hover strength 0..1
uniform float spd;   // pointer speed 0..1
uniform float t;
uniform float asp;   // width / height
varying vec2 uv;
float hash(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 d = (uv - m) * vec2(asp, 1.0);
  float r = length(d);
  float fall = exp(-r * r / 0.014);            // about a tenth of the frame around the pointer
  vec2 dir = d / (r + 1e-4);
  // scatter: sample from nearer the pointer, so the dots are pushed outward
  vec2 off = dir * fall * (0.04 + 0.035 * spd);
  // a ripple running out from the pointer
  off += dir * sin(r * 70.0 - t * 9.0) * fall * 0.006;
  // wiggle: little patches of dots jitter on their own orbits
  float h = hash(floor(uv * vec2(asp, 1.0) * 240.0));
  off += vec2(sin(t * 7.0 + h * 40.0), cos(t * 6.3 + h * 57.0)) * fall * (0.004 + 0.006 * spd);
  vec2 s = clamp(uv - off * k / vec2(asp, 1.0), 0.001, 0.999);
  gl_FragColor = vec4(texture2D(tex, s).rgb, 1.0);
}`;

export function OrcaVideo() {
  // null on the server; on the client the portal mounts and picks the clip for the screen size
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const mobile = useSyncExternalStore(subscribe, () => window.matchMedia(MQ).matches, () => false);
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const cvs = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!mounted) return;
    const el = box.current;
    const v = vid.current;
    if (!el || !v) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let playing = false;

    /* ---- hover shader (optional: without it the <video> shows as is) ---- */
    const cv = cvs.current;
    const gl = !still && cv ? cv.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false }) : null;
    let prog: WebGLProgram | null = null;
    let tex: WebGLTexture | null = null;
    let buf: WebGLBuffer | null = null;
    const U: Record<string, WebGLUniformLocation | null> = {};
    if (gl) {
      prog = gl.createProgram()!;
      for (const [type, src] of [
        [gl.VERTEX_SHADER, VERT],
        [gl.FRAGMENT_SHADER, FRAG],
      ] as const) {
        const sh = gl.createShader(type)!;
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        gl.attachShader(prog, sh);
        gl.deleteShader(sh);
      }
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.warn("[orca video] link:", gl.getProgramInfoLog(prog));
        gl.deleteProgram(prog);
        prog = null;
      } else {
        gl.useProgram(prog);
        buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, "p");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        // the clip is not a power of two: no mipmaps, clamped edges
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        for (const n of ["m", "k", "spd", "t", "asp"]) U[n] = gl.getUniformLocation(prog, n);
      }
    }
    let shown = false; // the canvas covers the video once it has drawn a frame
    let fresh = true; // a new video frame to upload
    type VFC = { requestVideoFrameCallback?: (cb: () => void) => number; cancelVideoFrameCallback?: (h: number) => void };
    const vv = v as HTMLVideoElement & VFC;
    let vfc = 0;
    const onVideoFrame = () => {
      fresh = true;
      vfc = vv.requestVideoFrameCallback!(onVideoFrame);
    };
    if (prog && vv.requestVideoFrameCallback) vfc = vv.requestVideoFrameCallback(onVideoFrame);

    // pointer, in viewport px; hover strength and speed ease in and out
    const ptr = { x: -1e4, y: -1e4, lx: -1e4, ly: -1e4, moved: -10, k: 0, spd: 0, last: 0 };
    const onMove = (e: PointerEvent) => {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.moved = performance.now() / 1000;
    };
    const onLeave = () => {
      ptr.moved = -10;
    };
    if (prog) {
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    const draw = (w: number, ht: number) => {
      if (!gl || !prog || v.readyState < 2) return;
      const now = performance.now() / 1000;
      const dt = Math.min(0.05, ptr.last ? now - ptr.last : 1 / 60);
      ptr.last = now;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cw = Math.max(1, Math.round(w * dpr));
      const ch = Math.max(1, Math.round(ht * dpr));
      if (cv!.width !== cw || cv!.height !== ch) {
        cv!.width = cw;
        cv!.height = ch;
        gl.viewport(0, 0, cw, ch);
      }
      if (fresh || !vv.requestVideoFrameCallback) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
        fresh = false;
      }
      // pointer → uv of the box (y up); strength follows recent movement over the box
      const r = el.getBoundingClientRect();
      const mx = (ptr.x - r.left) / r.width;
      const my = 1 - (ptr.y - r.top) / r.height;
      const over = mx > -0.1 && mx < 1.1 && my > -0.1 && my < 1.1;
      const active = over && now - ptr.moved < 1.4;
      const sp = Math.hypot(ptr.x - ptr.lx, ptr.y - ptr.ly) / Math.max(dt, 1e-3) / 1800; // ~1 at a brisk flick
      ptr.lx = ptr.x;
      ptr.ly = ptr.y;
      ptr.k += ((active ? 1 : 0) - ptr.k) * (1 - Math.exp(-(active ? 6 : 2.2) * dt));
      ptr.spd += (Math.min(1, sp) - ptr.spd) * (1 - Math.exp(-5 * dt));
      gl.uniform2f(U.m, mx, my);
      gl.uniform1f(U.k, ptr.k);
      gl.uniform1f(U.spd, ptr.spd);
      gl.uniform1f(U.t, now % 1000);
      gl.uniform1f(U.asp, r.width / Math.max(1, r.height));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!shown) {
        shown = true;
        cv!.style.opacity = "1";
      }
    };

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const hero = document.querySelector<HTMLElement>('[data-morph="hero"]');
      if (!hero) {
        el.style.opacity = "0";
        return;
      }
      const W = window.innerWidth;
      const H = window.innerHeight;
      const desk = W >= 1024;
      const h = hero.getBoundingClientRect();
      const z = document.querySelector('[data-morph-zone="services"]')?.getBoundingClientRect();

      // hero spot: centred on the band. The clip's swim uses its whole frame (the orca climbs,
      // loops and dives), so the frame must fit the screen: never taller than ~72% of it
      const hw = desk ? Math.min(W * 0.9, Math.max(h.height * 2.05, W * 0.58), ((H * 0.72) * 16) / 9) : W * 1.35;
      const hcx = h.left + h.width / 2;
      const hcy = h.top + h.height * (desk ? 0.54 : 0.5);
      // escort spot: right side, beside the copy
      const e = desk
        ? { cx: W * 0.74, cy: H * 0.46, w: W * 0.62 }
        : { cx: W * 0.62, cy: H * 0.22, w: W * 1.05 };

      const p = smooth(0, H * 0.55, H * 0.62 - h.bottom);
      const w = hw + (e.w - hw) * p;
      const cx = hcx + (e.cx - hcx) * p;
      // the hero spot is tied to the page; the escort spot to the screen
      const cy = h.bottom > 0 ? hcy + (e.cy - hcy) * p : e.cy;
      const dim = desk ? 0.55 : 0.42;
      let o = 1 + (dim - 1) * p;
      if (z) o *= 1 - smooth(H * 0.75, H * 0.35, z.top); // the services stage takes over
      const ht = (w * 9) / 16;

      el.style.width = `${w}px`;
      el.style.height = `${ht}px`;
      el.style.transform = `translate3d(${cx - w / 2}px, ${cy - ht / 2}px, 0)`;
      el.style.opacity = o.toFixed(3);
      if (o > 0.01) draw(w, ht);

      const want = o > 0.01 && !document.hidden && !still;
      if (want && !playing) {
        playing = true;
        v.play().catch(() => (playing = false));
      } else if (!want && playing) {
        playing = false;
        v.pause();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      if (vfc && vv.cancelVideoFrameCallback) vv.cancelVideoFrameCallback(vfc);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      if (gl && !gl.isContextLost()) {
        if (tex) gl.deleteTexture(tex);
        if (buf) gl.deleteBuffer(buf);
        if (prog) gl.deleteProgram(prog);
      }
      if (cv) cv.style.opacity = "0";
    };
  }, [mounted, mobile]);

  if (!mounted) return null;
  return createPortal(
    <div
      ref={box}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 -z-[5] mix-blend-screen will-change-transform"
      style={{ opacity: 0 }}
    >
      <video
        ref={vid}
        key={mobile ? "m" : "d"}
        className="h-full w-full object-cover"
        src={`${mobile ? "/brand/orca-swim-mobile.mp4" : "/brand/orca-swim.mp4"}?v=${CLIP_V}`}
        poster={`/brand/orca-swim-poster.jpg?v=${CLIP_V}`}
        muted
        loop
        playsInline
        preload="auto"
        disablePictureInPicture
      />
      {/* the same clip through the hover shader, over the video once it has drawn */}
      <canvas ref={cvs} key={mobile ? "cm" : "cd"} className="absolute inset-0 h-full w-full" style={{ opacity: 0 }} />
    </div>,
    document.body,
  );
}
