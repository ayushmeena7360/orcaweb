"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import orca from "../../../public/brand/orca-hero.webp";

/*
 * The hero orca, made of particles. The brand artwork is only the reference: its glowing dots
 * were extracted offline (scripts/build-orca-particles.py → public/brand/orca-particles.bin),
 * so every particle sits where the artwork has a dot, with its colour and size. There is no
 * traced outline, so there is no rim, and the fins and flukes are the artwork's own.
 *
 * The particles are swum by a skeleton in the vertex shader (small WebGL program, no library):
 *  - spine: a travelling wave starts small at the head and grows down the body to the flukes
 *    (the up-and-down stroke of a real orca); each particle is carried along the bent
 *    centreline and turned with its local slope, so the body flexes rather than shears
 *  - flukes: whip through the stroke a little behind the tail stock
 *  - pectoral fins: small steering adjustments about their roots, tied to the stroke
 *  - dorsal fin: carried and tilted by the body under it
 *  - path: each stroke surges the body forward; it glides through slow depth changes with its
 *    nose along the path, a touch of roll, and a turn toward the cursor
 *  - particles: they gather into the orca on load, shimmer and twinkle, scatter from the cursor
 *    and catch drifting light (caustics); the flukes shed a wake and bubbles rise past the body
 *
 * Time is integrated with the frame delta and the stroke rate / strength drift slowly, so the
 * cycle never visibly repeats. Reduced motion: the orca is drawn once, still. Without WebGL the
 * artwork itself is shown.
 */

const ART_W = 2000;
const ART_H = 868;
const HEAD: [number, number] = [1736, 457]; // snout
const TAIL: [number, number] = [279, 664]; // lower fluke tip
const FLUKE2: [number, number] = [543, 612]; // upper (near) fluke tip
const WAVE_K = 2.3; // phase lag head → flukes (the wave travels down the body)
const FORM = 2.2; // seconds for the particles to gather on load
// the canvas reaches this far (fraction of the artwork) past each side of the artwork, so the
// body can arc, climb and beat its flukes without being clipped
const PAD = 0.2;

const RIG = `
const vec2 S = vec2(${ART_W}.0, ${ART_H}.0);
const float PAD = ${PAD};
const vec2 H = vec2(${HEAD[0]}.0, ${HEAD[1]}.0);
const vec2 T = vec2(${TAIL[0]}.0, ${TAIL[1]}.0);
const float K = ${WAVE_K};
`;

/* the orca particles: x, y (artwork px), r, g, b, size (artwork px), kind (0 dot, 1 glow), rand */
const O_VERT = `
attribute vec4 a0;                     // x, y, size, kind
attribute vec4 a1;                     // r, g, b, rand
uniform float ph;                      // stroke phase (integrated on the CPU)
uniform float amp;                     // stroke amplitude, px at the flukes
uniform float bend;                    // body arc, px at the flukes (+ = tail up)
uniform float fin;                     // fin phase
uniform float t;
uniform float form;                    // 0 → 1 while the particles gather
uniform float scale;                   // device px per artwork px
uniform vec2 mouse;                    // cursor in artwork px (far away when none)
varying vec3 vCol;
varying float vA;
varying float vK;
${RIG}
vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }

// a fin: rotate the points of a capsule (root → tip, soft joint at the root) about the root
vec2 limb(vec2 P, vec2 root, vec2 tip, float halfW, float ang){
  vec2 ax = tip - root;
  float len = length(ax);
  vec2 u = ax / len;
  vec2 d = P - root;
  float along = dot(d, u) / len;
  float side = abs(d.x * u.y - d.y * u.x) / len;
  float w = smoothstep(-0.1, 0.4, along) * (1.0 - smoothstep(1.25, 1.6, along))
          * (1.0 - smoothstep(halfW, halfW * 2.0, side));
  return root + rot(d, ang * w);
}

// wave envelope along the body: a whisper at the head, growing to the flukes
float env(float q){ return 0.05 + 0.95 * pow(q, 2.4); }
float envD(float q){ return 0.95 * 2.4 * pow(max(q, 1e-4), 1.4); }

void main(){
  vec2 P = a0.xy;
  float r = a1.w;
  float glow = a0.w;

  // pectoral fins: small steering adjustments (the near, larger one and the far one)
  P = limb(P, vec2(1305.0, 632.0), vec2(1140.0, 805.0), 0.32, 0.09 * sin(fin) + 0.05 * sin(ph - 0.9));
  P = limb(P, vec2(1445.0, 648.0), vec2(1474.0, 775.0), 0.42, 0.08 * sin(fin + 1.1) + 0.04 * sin(ph - 0.5));

  // spine: carry the particle along the bent centreline, turned with its local slope
  float Lt = length(T - H);
  vec2 u = (T - H) / Lt;
  vec2 nr = vec2(-u.y, u.x);
  vec2 d = P - H;
  float s = dot(d, u);
  float n = dot(d, nr);
  float q = clamp(s / Lt, 0.0, 1.2);
  float w = ph - K * q;
  // travelling stroke wave plus a slow arc of the whole body (climbs curl the tail down)
  float f = amp * env(q) * sin(w) + bend * q * q;
  float slope = amp * (envD(q) * sin(w) - K * env(q) * cos(w)) / Lt + 2.0 * bend * q / Lt;
  float phi = atan(slope);
  vec2 nrm = nr * cos(phi) - u * sin(phi);
  P = H + u * s + nr * f + nrm * n;

  // flukes whip through the stroke a little behind the tail stock
  float qp = 0.8;
  vec2 piv = H + u * (qp * Lt) + nr * (amp * env(qp) * sin(ph - K * qp));
  P = piv + rot(P - piv, smoothstep(0.76, 0.9, q) * 0.16 * (amp / 100.0) * sin(ph - K - 0.9));

  // particle life: a slow shimmer, looser toward the tail (it trails a little spray)
  float loose = 1.5 + 5.0 * smoothstep(0.7, 1.05, q);
  P += vec2(sin(t * 0.7 + r * 40.0), cos(t * 0.9 + r * 57.0)) * loose;

  // cursor: particles under it scatter outward
  vec2 md = P - mouse;
  P += normalize(md + 0.0001) * exp(-dot(md, md) / 14000.0) * (40.0 + r * 30.0);

  // gather on load: each particle flies in from a little cloud around its place
  float e = clamp(form * 1.25 - r * 0.25, 0.0, 1.0);
  e = 1.0 - pow(1.0 - e, 3.0);
  vec2 from = vec2(cos(r * 91.0), sin(r * 91.0)) * (120.0 + r * 380.0);
  P += from * (1.0 - e);

  // light: caustics fixed in the water, drifting over the swimming body; twinkle
  vec2 g = P / 140.0;
  float ca = sin(g.x * 1.3 + t * 0.9 + sin(g.y * 1.7 - t * 0.6)) * sin(g.y * 1.1 - t * 0.7 + sin(g.x * 0.9 + t * 0.5));
  float tw = pow(0.5 + 0.5 * sin(t * (1.2 + r * 2.6) + r * 60.0), 8.0);
  vec3 col = a1.rgb;
  col += vec3(0.45, 0.85, 1.0) * pow(abs(ca), 3.0) * 0.3 * (1.0 - glow);
  col += col * tw * 0.8 * (1.0 - glow);
  vCol = col;
  vK = glow;
  vA = e * mix(1.0, 0.5 + 0.5 * sin(t * 0.5 + r * 20.0), glow * 0.6);

  vec2 c = (P / S + PAD) / (1.0 + 2.0 * PAD);
  gl_PointSize = max(1.25, a0.z * scale * (1.0 + tw * 0.35 * (1.0 - glow)));
  gl_Position = vec4(c.x * 2.0 - 1.0, 1.0 - c.y * 2.0, 0.0, 1.0);
}`;

const O_FRAG = `
precision mediump float;
varying vec3 vCol;
varying float vA;
varying float vK;
void main(){
  float r = length(gl_PointCoord * 2.0 - 1.0);
  if (r > 1.0) discard;
  // dot: a bright core with a soft edge; glow: a wide, very faint halo
  float dot = (1.0 - smoothstep(0.5, 1.0, r)) + (1.0 - smoothstep(0.0, 0.4, r)) * 0.6;
  float halo = pow(1.0 - r, 2.0) * 0.13;
  float a = mix(dot, halo, vK) * vA;
  gl_FragColor = vec4(vCol * a * mix(1.25, 1.0, vK), a * 0.9);
}`;

/* wake motes and bubbles: point sprites in artwork px */
const P_VERT = `
attribute vec4 p;                      // x, y (artwork px), size (px), alpha
attribute float kind;                  // 0 = mote, 1 = bubble
uniform float scale;
varying float vA;
varying float vK;
${RIG}
void main(){
  vec2 e = (p.xy / S + PAD) / (1.0 + 2.0 * PAD);
  float edge = smoothstep(0.0, 0.08, e.x) * (1.0 - smoothstep(0.9, 1.0, e.x))
             * smoothstep(0.0, 0.1, e.y) * (1.0 - smoothstep(0.92, 1.0, e.y));
  vA = p.w * edge;
  vK = kind;
  gl_PointSize = max(1.0, p.z * scale);
  gl_Position = vec4(e.x * 2.0 - 1.0, 1.0 - e.y * 2.0, 0.0, 1.0);
}`;

const P_FRAG = `
precision mediump float;
varying float vA;
varying float vK;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r = length(c);
  if (r > 1.0) discard;
  // mote: a soft glowing speck; bubble: a thin bright rim, clear middle and a highlight
  float mote = pow(1.0 - r, 1.6);
  float rim = smoothstep(0.62, 0.9, r) * (1.0 - smoothstep(0.9, 1.0, r));
  float hi = (1.0 - smoothstep(0.0, 0.28, length(c - vec2(-0.35, 0.38)))) * 0.9;
  float bub = rim * 0.75 + hi + 0.06;
  float a = mix(mote, bub, vK) * vA;
  vec3 col = mix(vec3(0.62, 0.93, 1.0), vec3(0.8, 0.97, 1.0), vK);
  gl_FragColor = vec4(col * a, a);
}`;

const STRIDE = 5; // wake: x, y, size, alpha, kind

type Mode = "pending" | "live" | "fallback";

export function OrcaHeroArt() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>("pending");

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const fail = () => setMode("fallback");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = cv.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl || gl.isContextLost()) return fail();

    const small = window.matchMedia("(max-width: 767px)").matches;
    const MAXP = small ? 180 : 380; // wake ribbons + bubbles

    const program = (vs: string, fs: string) => {
      const pr = gl.createProgram()!;
      for (const [type, src] of [
        [gl.VERTEX_SHADER, vs],
        [gl.FRAGMENT_SHADER, fs],
      ] as const) {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("[orca] shader:", gl.getShaderInfoLog(s));
        gl.attachShader(pr, s);
        gl.deleteShader(s); // freed with the program
      }
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
        console.warn("[orca] link:", gl.getProgramInfoLog(pr));
        return null;
      }
      return pr;
    };
    const oprog = program(O_VERT, O_FRAG);
    const pprog = program(P_VERT, P_FRAG);
    if (!oprog || !pprog) return fail();

    const oBuf = gl.createBuffer();
    let count = 0;
    const aO0 = gl.getAttribLocation(oprog, "a0");
    const aO1 = gl.getAttribLocation(oprog, "a1");
    const U = {
      ph: gl.getUniformLocation(oprog, "ph"),
      amp: gl.getUniformLocation(oprog, "amp"),
      bend: gl.getUniformLocation(oprog, "bend"),
      fin: gl.getUniformLocation(oprog, "fin"),
      t: gl.getUniformLocation(oprog, "t"),
      form: gl.getUniformLocation(oprog, "form"),
      scale: gl.getUniformLocation(oprog, "scale"),
      mouse: gl.getUniformLocation(oprog, "mouse"),
    };

    /* ---- wake motes + bubbles: a fixed pool, updated in place ---- */
    const pdata = new Float32Array(MAXP * STRIDE);
    const vel = new Float32Array(MAXP * 2);
    const life = new Float32Array(MAXP); // remaining seconds (≤ 0 = free)
    const span = new Float32Array(MAXP);
    const base = new Float32Array(MAXP * 2); // size, peak alpha
    const pBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pBuf);
    gl.bufferData(gl.ARRAY_BUFFER, pdata.byteLength, gl.DYNAMIC_DRAW);
    const aP = gl.getAttribLocation(pprog, "p");
    const aKind = gl.getAttribLocation(pprog, "kind");
    const uPScale = gl.getUniformLocation(pprog, "scale");
    let cursor = 0;
    const spawn = (x: number, y: number, vx: number, vy: number, size: number, alpha: number, kind: number, secs: number) => {
      let i = -1;
      for (let k = 0; k < MAXP; k++) {
        const j = (cursor + k) % MAXP;
        if (life[j] <= 0) {
          i = j;
          break;
        }
      }
      if (i < 0) i = cursor; // pool full: recycle the oldest
      cursor = (i + 1) % MAXP;
      const o = i * STRIDE;
      pdata[o] = x;
      pdata[o + 1] = y;
      pdata[o + 2] = size;
      pdata[o + 3] = 0;
      pdata[o + 4] = kind;
      vel[i * 2] = vx;
      vel[i * 2 + 1] = vy;
      life[i] = span[i] = secs;
      base[i * 2] = size;
      base[i * 2 + 1] = alpha;
    };

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    const body = cv.parentElement!;

    // pointer: -1..1 across the window (the turn) and the cursor in 0..1 of the canvas, y down
    const ptr = { x: 0, y: 0, tx: 0, ty: 0, mx: 9, my: 9, tmx: 9, tmy: 9 };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      ptr.tx = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.ty = (e.clientY / window.innerHeight) * 2 - 1;
      const r = cv.getBoundingClientRect();
      ptr.tmx = (e.clientX - r.left) / r.width;
      ptr.tmy = (e.clientY - r.top) / r.height;
    };
    const onLeave = () => {
      ptr.tmx = 9;
      ptr.tmy = 9;
    };
    if (!reduced) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    let raf = 0;
    let disposed = false;
    let visible = true;
    let ready = false;
    let scale = 1;

    const size = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      scale = cv.width / (ART_W * (1 + 2 * PAD));
      gl.viewport(0, 0, cv.width, cv.height);
      if (reduced && ready) draw(0);
    };

    /* ---- the swim: state integrated with the frame delta ---- */
    const Lt = Math.hypot(TAIL[0] - HEAD[0], TAIL[1] - HEAD[1]);
    const ux = (TAIL[0] - HEAD[0]) / Lt;
    const uy = (TAIL[1] - HEAD[1]) / Lt;
    const env = (q: number) => 0.05 + 0.95 * Math.pow(q, 2.4);
    const sim = { t: 0, real: 0, ph: 0, fin: 0, amp: 80, bend: 0, pitch: 0, effort: 0.3, wake: 0, bubble: 1.2, last: 0 };

    const step = (dt: number) => {
      sim.real += dt;
      const t = (sim.t += dt);
      const k = (rate: number) => 1 - Math.exp(-rate * dt); // frame-rate independent easing

      // the swim programme (like a real orca): it cruises, then climbs or dives along a slow
      // path. Its nose follows the path (pitch), the body arcs into the turn (tail curls the
      // other way), and climbing takes effort: bigger, faster strokes. Two incommensurate
      // waves, so the pattern never visibly repeats.
      const depth = (x: number) => Math.sin(x * 0.42) * 4.6 + Math.sin(x * 0.97 + 1.3) * 1.8; // % of height, down +
      const pathV = (depth(t + 0.2) - depth(t - 0.2)) / 0.4; // %/s
      const climb = Math.max(-1, Math.min(1, -pathV / 2.2)); // +1 rising hard, −1 diving
      sim.pitch += (climb * 0.27 - sim.pitch) * k(1.4);
      sim.bend += (-climb * 125 - sim.bend) * k(1.1);
      sim.effort += (0.3 + 0.7 * Math.abs(climb) - sim.effort) * k(0.9);
      // stroke: a lazy beat every ~2.9 s when cruising, ~1.4 s when it powers up
      const rate = 2.2 + 2.3 * sim.effort;
      sim.amp = 62 + 105 * sim.effort;
      sim.ph += rate * dt;
      sim.fin += 1.1 * dt;
      const ph = sim.ph;
      const amp = sim.amp;

      const k3 = Math.min(1, dt * 1.6); // softer turn toward the cursor
      ptr.x += (ptr.tx - ptr.x) * k3;
      ptr.y += (ptr.ty - ptr.y) * k3;
      // the push follows fast; jump straight in/out when the cursor enters or leaves
      const far = ptr.tmx > 5 || ptr.mx > 5;
      const kf = Math.min(1, dt * 15);
      ptr.mx = far ? ptr.tmx : ptr.mx + (ptr.tmx - ptr.mx) * kf;
      ptr.my = far ? ptr.tmy : ptr.my + (ptr.tmy - ptr.my) * kf;

      // placement: each stroke surges it forward a touch, it rises and sinks along the path,
      // banks (rotateX shows a little belly in a climb) and turns toward the cursor
      const dx = Math.sin(t * 0.16) * 2.4 + Math.sin(t * 0.07 + 1) * 1.2 + Math.sin(ph * 2 - 1.2) * 0.35 * sim.effort;
      const dy = depth(t) + Math.sin(ph + 0.6) * 0.5;
      const rz = -sim.pitch + ptr.y * 0.02;
      const rx = 0.05 + Math.sin(t * 0.27 + 0.5) * 0.12 + Math.max(0, sim.pitch) * 0.35 - ptr.y * 0.05;
      const ry = Math.sin(t * 0.19) * 0.12 + ptr.x * 0.12;
      body.style.transform = `perspective(1400px) translate3d(${dx.toFixed(3)}%, ${dy.toFixed(3)}%, 0) rotateX(${rx.toFixed(4)}rad) rotateY(${ry.toFixed(4)}rad) rotateZ(${rz.toFixed(4)}rad)`;

      /* water: the flukes shed a wake; bubbles rise past the head and back */
      if (sim.real < FORM * 0.6) return;
      const tailV = Math.abs(amp * rate * Math.cos(ph - WAVE_K)); // px/s at the fluke tips
      sim.wake += dt * (34 + tailV * 0.12) * (small ? 0.5 : 1);
      while (sim.wake >= 1) {
        sim.wake -= 1;
        // emitted right at the moving fluke tips, they drift back slowly, so the stroke draws
        // a sinuous glowing ribbon behind the tail (as in the reference)
        const kk = Math.random() < 0.6 ? Math.random() * 0.15 : Math.random();
        const rx0 = TAIL[0] + (FLUKE2[0] - TAIL[0]) * kk;
        const ry0 = TAIL[1] + (FLUKE2[1] - TAIL[1]) * kk;
        const q = ((rx0 - HEAD[0]) * ux + (ry0 - HEAD[1]) * uy) / Lt;
        const off = amp * env(q) * Math.sin(ph - WAVE_K * q) + sim.bend * q * q;
        const swing = amp * env(q) * rate * Math.cos(ph - WAVE_K * q);
        const spark = Math.random() < 0.04;
        spawn(
          rx0 - uy * off + (Math.random() - 0.5) * 14,
          ry0 + ux * off + (Math.random() - 0.5) * 14,
          -38 - Math.random() * 30,
          swing * 0.06 + (Math.random() - 0.5) * 12,
          spark ? 6 + Math.random() * 3 : 2 + Math.random() * 2.5,
          spark ? 0.95 : 0.3 + Math.random() * 0.4,
          0,
          spark ? 2.6 + Math.random() : 2.2 + Math.random() * 1.6,
        );
      }
      sim.bubble -= dt;
      if (sim.bubble <= 0) {
        sim.bubble = 0.35 + Math.random() * (small ? 1.4 : 0.9);
        const k = Math.random();
        const bx = 1660 - k * 820 + (Math.random() - 0.5) * 60;
        const by = 420 + k * 80 + (Math.random() - 0.5) * 120;
        const r = 5 + Math.random() * 11;
        spawn(bx, by, -25 - Math.random() * 30, -55 - r * 2.2, r, 0.55 + Math.random() * 0.3, 1, 3.5 + Math.random() * 2);
      }
      for (let i = 0; i < MAXP; i++) {
        const o = i * STRIDE;
        if (life[i] <= 0) {
          pdata[o + 3] = 0;
          continue;
        }
        life[i] -= dt;
        const age = 1 - life[i] / span[i];
        const bub = pdata[o + 4] > 0.5;
        const drag = Math.exp(-(bub ? 0.15 : 0.45) * dt);
        vel[i * 2] *= drag;
        vel[i * 2 + 1] = vel[i * 2 + 1] * drag + (bub ? 0 : -6 * dt);
        pdata[o] += (vel[i * 2] + (bub ? Math.sin(t * 3 + i) * 14 : 0)) * dt;
        pdata[o + 1] += vel[i * 2 + 1] * dt;
        const fade = Math.min(1, age * 6) * (1 - Math.max(0, age - 0.55) / 0.45);
        pdata[o + 3] = base[i * 2 + 1] * Math.max(0, fade);
        pdata[o + 2] = base[i * 2] * (bub ? 1 + age * 0.25 : 1 - age * 0.4);
      }
    };

    const draw = (form: number) => {
      gl.clear(gl.COLOR_BUFFER_BIT);

      // the orca
      gl.useProgram(oprog);
      gl.bindBuffer(gl.ARRAY_BUFFER, oBuf);
      gl.enableVertexAttribArray(aO0);
      gl.vertexAttribPointer(aO0, 4, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(aO1);
      gl.vertexAttribPointer(aO1, 4, gl.FLOAT, false, 32, 16);
      gl.uniform1f(U.ph, sim.ph);
      gl.uniform1f(U.amp, reduced ? 0 : sim.amp);
      gl.uniform1f(U.fin, sim.fin);
      gl.uniform1f(U.t, sim.t);
      gl.uniform1f(U.form, form);
      gl.uniform1f(U.scale, scale);
      // cursor: canvas fraction → artwork px (the canvas overhangs the artwork by PAD)
      gl.uniform2f(U.mouse, (ptr.mx * (1 + 2 * PAD) - PAD) * ART_W, (ptr.my * (1 + 2 * PAD) - PAD) * ART_H);
      gl.uniform1f(U.bend, reduced ? 0 : sim.bend);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.disableVertexAttribArray(aO0);
      gl.disableVertexAttribArray(aO1);
      if (reduced) return;

      // wake + bubbles
      gl.useProgram(pprog);
      gl.bindBuffer(gl.ARRAY_BUFFER, pBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pdata);
      gl.enableVertexAttribArray(aP);
      gl.vertexAttribPointer(aP, 4, gl.FLOAT, false, STRIDE * 4, 0);
      gl.enableVertexAttribArray(aKind);
      gl.vertexAttribPointer(aKind, 1, gl.FLOAT, false, STRIDE * 4, 16);
      gl.uniform1f(uPScale, scale);
      gl.drawArrays(gl.POINTS, 0, MAXP);
      gl.disableVertexAttribArray(aP);
      gl.disableVertexAttribArray(aKind);
    };

    const frame = (now: number) => {
      raf = 0;
      if (!ready || !visible || disposed) return;
      // delta time, clamped so a background tab or a hitch never makes the whale jump
      const dt = sim.last ? Math.min((now - sim.last) / 1000, 1 / 20) : 1 / 60;
      sim.last = now;
      step(dt);
      draw(Math.min(1, sim.real / FORM));
      raf = requestAnimationFrame(frame);
    };
    const resume = () => {
      if (!reduced && !raf && ready && visible && !disposed) {
        sim.last = 0; // restart the clock without a jump
        raf = requestAnimationFrame(frame);
      }
    };

    const ro = new ResizeObserver(size);
    ro.observe(cv);
    size();
    // pause while the hero is off screen
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      resume();
    });
    io.observe(cv);

    // the particle set (see scripts/build-orca-particles.py)
    const ctrl = new AbortController();
    fetch("/brand/orca-particles.bin", { signal: ctrl.signal })
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((buf) => {
        if (disposed || gl.isContextLost()) return;
        const dv = new DataView(buf);
        const total = Math.floor(buf.byteLength / 10);
        // phones draw an even subsample (the set is shuffled)
        count = small ? Math.round(total * 0.62) : total;
        const data = new Float32Array(count * 8);
        for (let i = 0, o = 0; i < count; i++) {
          const b = i * 10;
          data[o++] = dv.getUint16(b, true) / 32;
          data[o++] = dv.getUint16(b + 2, true) / 32;
          // a smaller set needs slightly bigger dots to hold the same density
          data[o++] = (dv.getUint8(b + 7) / 16) * (small ? 1.2 : 1);
          data[o++] = dv.getUint8(b + 8);
          data[o++] = dv.getUint8(b + 4) / 255;
          data[o++] = dv.getUint8(b + 5) / 255;
          data[o++] = dv.getUint8(b + 6) / 255;
          data[o++] = Math.random();
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, oBuf);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        ready = true;
        setMode("live");
        if (reduced) draw(1);
        else resume();
      })
      .catch((err) => {
        if (!disposed && (err as Error).name !== "AbortError") fail();
      });

    return () => {
      // free the GPU objects but leave the context itself to the browser: React may re-run this
      // effect on the same canvas, and a lost context cannot be used again
      disposed = true;
      ctrl.abort();
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      if (!gl.isContextLost()) {
        gl.deleteBuffer(oBuf);
        gl.deleteBuffer(pBuf);
        gl.deleteProgram(oprog);
        gl.deleteProgram(pprog);
      }
    };
  }, []);

  return (
    <div className="orca-art relative h-full w-full will-change-transform">
      {/* only when WebGL is unavailable: the reference artwork itself */}
      {mode === "fallback" && <Image src={orca} alt="" fill sizes="(min-width:1024px) 1300px, 120vw" className="orca-art__still object-cover" />}
      <canvas
        ref={canvas}
        style={{ left: `${-PAD * 100}%`, top: `${-PAD * 100}%`, width: `${(1 + 2 * PAD) * 100}%`, height: `${(1 + 2 * PAD) * 100}%` }}
        className={`absolute transition-opacity duration-500 ${mode === "live" ? "opacity-100" : "opacity-0"}`} />
    </div>
  );
}
