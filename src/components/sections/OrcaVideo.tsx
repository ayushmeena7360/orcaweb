"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

/**
 * The site's one orca: the brand's swimming-orca clip, with its water cut away and its glow toned down
 * (scripts/build-orca-loop.py), looped seamlessly so the orca never stops swimming. Shown with
 * mix-blend-mode: screen, the black drops out and the orca swims in the site's own ocean.
 *
 * It lives in a fixed layer behind the page. It sits in the hero band ([data-morph="hero"]) and,
 * as the reader scrolls, swims down into its own clear space in the next section ([data-orca-rest]),
 * so it never rests behind text that is being read.
 * On inner pages it swims inside the page's <OrcaSpot /> boxes ([data-orca]) and scrolls with them;
 * one clip serves every spot on the page (it moves to the one in view).
 *
 * Cursor: the same response as the service icons (three/OceanMorph.tsx). The clip is drawn through
 * a small WebGL shader that pushes the orca's dots softly away from the pointer and lights them up,
 * and the whole orca leans toward the pointer. The plain <video> stays underneath, so without
 * WebGL (or with reduced motion) it simply plays.
 */
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** first matching element that is really laid out (skips hidden, kept-alive pages) */
const rendered = (sel: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(sel)).find((el) => el.getClientRects().length > 0) ?? null;

const MQ = "(max-width: 767px)";
// bump when the clip is rebuilt (scripts/build-orca-loop.py) so browsers and CDNs fetch the new one
const CLIP_V = 3;

/** A place on an inner page where the orca swims. Size it with className; render <OrcaVideo /> once per page. */
export function OrcaSpot({ className = "" }: { className?: string }) {
  return <div aria-hidden data-orca className={`pointer-events-none ${className}`} />;
}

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
precision highp float;
uniform sampler2D tex;
uniform vec2 m;      // pointer in uv (y up)
uniform float k;     // strength 0..1
uniform float asp;   // width / height of the clip
uniform float s;     // clip height / screen height: the effect keeps one size on screen
varying vec2 uv;
const float PUSH = 0.026;
const float TIGHT = 170.0;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// colour at offset d (screen heights) from the pointer once the dots there have been pushed
// outward by push * exp(-r*r*TIGHT): finds where the dot now at d came from
vec3 pushed(vec2 d, float push){
  float r = length(d);
  float q = r;
  for (int i = 0; i < 6; i++) q = mix(q, r - push * k * exp(-q * q * TIGHT), 0.7);
  vec2 from = m + d / max(r, 1e-4) * max(q, 0.0) / s / vec2(asp, 1.0);
  return texture2D(tex, clamp(from, 0.001, 0.999)).rgb * smoothstep(-0.012, 0.006, q);
}
void main(){
  vec2 pos = uv * vec2(asp, 1.0) * s;          // in screen heights: one size on every screen
  vec2 mp = m * vec2(asp, 1.0) * s;
  vec2 d = pos - mp;
  float f = exp(-dot(d, d) * TIGHT) * k;
  vec3 c = texture2D(tex, uv).rgb;
  if (f > 0.004) {
    c = pushed(d, PUSH);
    // near the pointer the orca breaks into loose grains, each pushed a little differently, so
    // its solid white patches scatter into dots like the icons instead of bending like glass
    vec2 g = mat2(0.891, 0.454, -0.454, 0.891) * pos * 210.0; // tilted, rows shifted: no visible grid
    float row = hash(vec2(floor(g.y), 3.1));
    g.x += row;
    vec2 id = floor(g);
    float h = hash(id);
    vec2 off = (vec2(h, hash(id + 7.3)) - 0.5) * 0.5;
    vec3 grain = pushed(((id + 0.5 + off - vec2(row, 0.0)) * mat2(0.891, 0.454, -0.454, 0.891)) / 210.0 - mp, PUSH * (0.55 + 0.9 * h));
    float dotMask = smoothstep(0.42, 0.12, length(fract(g) - 0.5 - off));
    c = mix(c, grain * dotMask * 1.7, smoothstep(0.04, 0.4, f));
  }
  gl_FragColor = vec4(c * (1.0 + f * 0.7), 1.0);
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
    // Touch devices have no hover pointer, so the shader adds nothing — and its per-frame video
    // upload + draw is what makes the orca stutter as it swims down on phones. Skip it there and
    // let the plain <video> play, which follows the scroll smoothly.
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let raf = 0;
    let playing = false;

    /* ---- hover shader (optional: without it the <video> shows as is) ---- */
    const cv = cvs.current;
    const gl = !still && !coarse && cv ? cv.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false }) : null;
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
        for (const n of ["m", "k", "asp", "s"]) U[n] = gl.getUniformLocation(prog, n);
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

    // pointer in viewport px (x, y trail it smoothly); a mouse always counts, a finger while it moves
    const ptr = { tx: 0, ty: 0, x: 0, y: 0, on: false, mouse: false, moved: -10, k: 0, last: 0, rx: 0, ry: 0 };
    const onMove = (e: PointerEvent) => {
      ptr.tx = e.clientX;
      ptr.ty = e.clientY;
      if (!ptr.on) [ptr.x, ptr.y] = [ptr.tx, ptr.ty];
      ptr.on = true;
      ptr.mouse = e.pointerType === "mouse";
      ptr.moved = performance.now() / 1000;
    };
    const onLeave = () => {
      ptr.on = false;
    };
    if (prog) {
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    const draw = (cx: number, cy: number, w: number, ht: number) => {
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
      const ease = 1 - Math.exp(-8 * dt);
      ptr.x += (ptr.tx - ptr.x) * ease;
      ptr.y += (ptr.ty - ptr.y) * ease;
      const active = ptr.on && (ptr.mouse || now - ptr.moved < 1.2);
      ptr.k += ((active ? 1 : 0) - ptr.k) * (1 - Math.exp(-5 * dt));
      gl.uniform2f(U.m, (ptr.x - cx) / w + 0.5, 0.5 - (ptr.y - cy) / ht);
      gl.uniform1f(U.k, ptr.k);
      gl.uniform1f(U.asp, w / ht);
      gl.uniform1f(U.s, ht / window.innerHeight);
      // lean toward the mouse, like the icons do
      const lean = ptr.on && ptr.mouse ? 1 : 0;
      ptr.ry += (lean * (ptr.x / window.innerWidth - 0.5) * 14 - ptr.ry) * (1 - Math.exp(-2.5 * dt));
      ptr.rx += (lean * (0.5 - ptr.y / window.innerHeight) * 10 - ptr.rx) * (1 - Math.exp(-2.5 * dt));
      cv!.style.transform = `perspective(${Math.round(w * 1.4)}px) rotateX(${ptr.rx.toFixed(2)}deg) rotateY(${ptr.ry.toFixed(2)}deg)`;
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!shown) {
        shown = true;
        cv!.style.opacity = "1";
        v.style.opacity = "0"; // keeps playing underneath; only the drawn orca leans and scatters
      }
    };

    const frame = () => {
      raf = requestAnimationFrame(frame);
      // Next keeps visited pages mounted but hidden, so only count what is really rendered:
      // otherwise the hidden home page would keep steering the orca of the page being read
      const hero = rendered('[data-morph="hero"]');
      const W = window.innerWidth;
      const H = window.innerHeight;
      if (!hero) {
        // inner page: the spot showing the most of itself, if any
        let spot: DOMRect | null = null;
        let most = 0;
        document.querySelectorAll("[data-orca]").forEach((s) => {
          const r = s.getBoundingClientRect();
          const seen = Math.min(r.bottom, H) - Math.max(r.top, 0);
          if (seen > most) [spot, most] = [r, seen];
        });
        if (spot) {
          const { left, top, width, height } = spot as DOMRect;
          const w = Math.min(width, (height * 16) / 9);
          place(left + width / 2, top + height / 2, w, 1);
        } else place(0, 0, 16, 0);
        return;
      }
      const desk = W >= 1024;
      const h = hero.getBoundingClientRect();
      const rest = rendered("[data-orca-rest]")?.getBoundingClientRect();

      // hero spot: centred, standing on the band's lower edge. The clip's swim uses its whole frame
      // (the orca climbs, loops and dives), so the frame ends just below the top of the title: the
      // flukes may brush the big name but never cross the tagline or the copy
      const hh = Math.min(h.height * 1.12, (W * (desk ? 0.9 : 1.35) * 9) / 16);
      const hw = (hh * 16) / 9;
      const hcx = h.left + h.width / 2;
      const hcy = h.bottom - H * 0.025 - hh / 2;
      if (!rest) {
        place(hcx, hcy, hw, 1);
        return;
      }
      // swim from the hero to the resting spot while that spot rises from the bottom of the screen
      // to its middle; faint on the way, as it crosses the copy in between
      const rcy = rest.top + rest.height / 2;
      const p = smooth(H * 1.05, H * 0.62, rcy);
      const rw = Math.min(rest.width, (rest.height * 16) / 9);
      place(
        hcx + (rest.left + rest.width / 2 - hcx) * p,
        hcy + (rcy - hcy) * p,
        hw + (rw - hw) * p,
        1 - 0.8 * Math.sin(Math.PI * p),
      );
    };

    /** put the clip on screen (centre, width, opacity); it only plays while it can be seen */
    const place = (cx: number, cy: number, w: number, o: number) => {
      const ht = (w * 9) / 16;
      if (cy + ht / 2 < 0 || cy - ht / 2 > window.innerHeight) o = 0;
      el.style.width = `${w}px`;
      el.style.height = `${ht}px`;
      el.style.transform = `translate3d(${cx - w / 2}px, ${cy - ht / 2}px, 0)`;
      el.style.opacity = o.toFixed(3);
      if (o > 0.01) draw(cx, cy, w, ht);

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
      v.pause(); // the page may only be hidden, not gone
      if (gl && !gl.isContextLost()) {
        if (tex) gl.deleteTexture(tex);
        if (buf) gl.deleteBuffer(buf);
        if (prog) gl.deleteProgram(prog);
      }
      if (cv) cv.style.opacity = "0";
      v.style.opacity = "";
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
