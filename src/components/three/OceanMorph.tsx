"use client";
/* eslint-disable react-hooks/immutability -- three.js geometry/material are imperative objects mutated every frame inside R3F's useFrame; that is the intended pattern and never affects React render output. */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getTarget, iconKeys, type Target } from "./morphTargets";
import { Constellation } from "./PlexusOrca";
import { Dust } from "./Scenes";
import { bindPointer, pointer } from "./pointer";
import { getQuality } from "./Stage";

/*
 * One particle cloud for the whole home page, drawn on a fixed full-screen canvas:
 *   hero            → a dense dot orca swimming in the hero's band ([data-morph="hero"])
 *   hero → services → the orca escorts the reader, dimmed
 *   services        → the same dots re-form into the active service's icon inside the sticky
 *                     panel ([data-morph="services"], data-key = service slug, data-colors)
 *   below           → fades out and stops rendering until scrolled back
 * Anchors are read from the DOM every frame, so layout stays in CSS.
 */

const FOV = 45;
const CAM_Z = 6;

const vertex = /* glsl */ `
uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
uniform float uScatter;
uniform float uSwim;
uniform vec2 uMouse;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform vec3 uMark;
attribute float aRand;
attribute float aTone;
attribute float aScale;
attribute vec3 aNormal;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec3 p = position;
  // tail-stroke swim: a vertical body wave growing toward the flukes (orca only)
  float w = smoothstep(0.9, -2.9, p.x);
  p.y += sin(p.x * 1.25 + uTime * 1.25) * 0.17 * w * w * uSwim;
  p.y += sin(uTime * 1.25 + 1.4) * 0.02 * (1.0 - w) * uSwim;
  // gentle shimmer + burst when the form changes
  vec3 dir = normalize(p + vec3(0.0001, 0.0002, 0.0003));
  p += dir * uScatter * (0.6 + aRand * 2.4);
  p.z += sin(uTime * 0.8 + aRand * 30.0) * 0.02;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec2 d = mv.xy - uMouse;
  float f = exp(-dot(d, d) * 3.0) * 0.55;
  mv.xy += normalize(d + 0.0001) * f * 0.35;
  gl_Position = projectionMatrix * mv;
  float facing = 1.0;
  float rim = 0.0;
  if (dot(aNormal, aNormal) > 0.01) {
    float nz = normalize(normalMatrix * aNormal).z;
    facing = smoothstep(-0.35, 0.3, nz);
    // silhouette glow: surfaces turning away from the camera outline the body
    rim = pow(1.0 - abs(nz), 2.2) * step(-0.2, nz);
  }
  // a soft twinkle (no hard flicker); outline dots stay steady so the contour holds
  float tw = mix(0.97, 0.84 + 0.16 * sin(uTime * 1.7 + aRand * 40.0), aScale);
  gl_PointSize = uSize * uPixelRatio * aScale * (0.7 + aRand * 0.45) * tw * mix(0.55, 1.0, facing) * (1.0 + aTone * 0.45 * facing + rim * 0.35) / -mv.z;
  float h = clamp(p.y * 0.3 + 0.5, 0.0, 1.0);
  vec3 c = mix(uColorA, uColorB, h);
  c = mix(c, uColorC, smoothstep(0.8, 1.0, aRand));
  c = mix(c, uMark, aTone * facing);
  c += uColorC * rim * 0.6;
  vColor = c * (1.0 + f * 1.4);
  vAlpha = mix(0.04, 1.0, facing) * (1.0 + aTone * 0.4);
}`;

const fragment = /* glsl */ `
uniform float uOpacity;
varying vec3 vColor;
varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = pow(smoothstep(0.5, 0.0, d), 1.7) * vAlpha * uOpacity;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * 1.3, a);
}`;

const ORCA_COLORS = ["#0b5a96", "#33c2f0", "#b8f4ff"];

type Rect = { left: number; top: number; width: number; height: number };

/** First matching element that is actually rendered (skips kept-alive hidden routes). */
const pick = (sel: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(sel)).find((el) => el.getClientRects().length > 0) ?? null;

function Cloud({ n, size, reduced }: { n: number; size: number; reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const { gl, invalidate } = useThree();
  const setFrameloop = useThree((s) => s.setFrameloop);
  // this page's canvas may sit in a hidden (kept-alive) route: sleep until it is shown
  const shown = () => gl.domElement.getClientRects().length > 0;
  const st = useRef({
    key: "orca",
    target: null as Target | null,
    settled: true,
    burst: reduced ? 0 : 1.2,
    opacity: 0,
    swim: 1,
    fit: 1,
    first: true,
    hiddenFor: 0,
    lastRect: null as Rect | null,
    front: false,
  });

  const { geometry, material } = useMemo(() => {
    const t = getTarget("orca", n);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(t.pos.slice(), 3));
    g.setAttribute("aTone", new THREE.BufferAttribute(t.tone.slice(), 1));
    g.setAttribute("aScale", new THREE.BufferAttribute(t.scale ? t.scale.slice() : new Float32Array(n).fill(1), 1));
    g.setAttribute("aNormal", new THREE.BufferAttribute(t.normal.slice(), 3));
    const r = new Float32Array(n);
    for (let i = 0; i < n; i++) r[i] = ((i * 9301 + 49297) % 233280) / 233280;
    g.setAttribute("aRand", new THREE.BufferAttribute(r, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);
    const m = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: size },
        uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
        uScatter: { value: reduced ? 0 : 1.2 },
        uSwim: { value: reduced ? 0 : 1 },
        uOpacity: { value: 0 },
        uMouse: { value: new THREE.Vector2(99, 99) },
        uColorA: { value: new THREE.Color(ORCA_COLORS[0]) },
        uColorB: { value: new THREE.Color(ORCA_COLORS[1]) },
        uColorC: { value: new THREE.Color(ORCA_COLORS[2]) },
        uMark: { value: new THREE.Color("#eefcff") },
      },
    });
    return { geometry: g, material: m };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- built once per particle count
  }, [n]);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  // reduced motion renders on demand: redraw when the page scrolls
  useEffect(() => {
    if (!reduced) return;
    const on = () => invalidate();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    invalidate();
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [reduced, invalidate]);

  const tmp = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const s = st.current;
    const u = material.uniforms;
    const dt = Math.min(delta, 1 / 20);
    u.uTime.value += dt;
    const W = state.size.width;
    const H = state.size.height;
    const t = u.uTime.value;

    // ── where are we on the page? ──
    const hero = pick('[data-morph="hero"]');
    const zone = pick('[data-morph-zone="services"]');
    const panel = pick('[data-morph="services"]');
    const solo = pick('[data-morph="icon"]');
    const z = zone?.getBoundingClientRect();
    let key = "orca";
    let rect: Rect | null = null;
    let opacity = 1;
    let colors = ORCA_COLORS;
    let fit = W < 1024 ? 0.8 : 1.06;
    /** draw above the page (icons, page-hero forms) instead of swimming behind it */
    let front = false;
    if (z && panel && z.top < H * 0.5 && z.bottom > H * 0.1) {
      key = `icon:${panel.dataset.key}`;
      rect = panel.getBoundingClientRect();
      colors = (panel.dataset.colors || "").split(",").length === 3 ? panel.dataset.colors!.split(",") : ORCA_COLORS;
      fit = 0.62;
      front = true;
    } else {
      const h = hero?.getBoundingClientRect();
      const o = solo?.getBoundingClientRect();
      const desk = W >= 1024;
      // escort: once its anchor scrolls away the orca glides down with the reader and keeps
      // swimming beside the content, dimmed so copy stays readable
      const escort: Rect = desk
        ? { left: W * 0.5, top: H * 0.16, width: W * 0.48, height: H * 0.6 }
        : { left: W * 0.28, top: H * 0.09, width: W * 0.72, height: H * 0.24 };
      const pastServices = !!z && z.bottom < H * 0.1;
      if (h && h.bottom > 0 && !pastServices) {
        // blend continuously from the hero band to the escort spot (no jump)
        const p = THREE.MathUtils.smoothstep(H * 0.62 - h.bottom, 0, H * 0.55);
        rect = {
          left: h.left + (escort.left - h.left) * p,
          top: h.top + (escort.top - h.top) * p,
          width: h.width + (escort.width - h.width) * p,
          height: h.height + (escort.height - h.height) * p,
        };
        // the hero's orca is the swimming video (OrcaVideo), which follows the reader down
        // itself, so the dot cloud stays hidden here
        opacity = 0;
      } else if (solo && o && o.bottom > H * 0.08 && o.top < H) {
        // a page's own form in its hero: a service icon, a page icon, or the orca
        const k = solo.dataset.key || "orca";
        key = k === "orca" ? "orca" : `icon:${k}`;
        rect = o;
        const cs = (solo.dataset.colors || "").split(",");
        if (cs.length === 3) colors = cs;
        fit = k === "orca" ? 1 : 0.8;
        front = true;
      } else if (hero && z && !pastServices) {
        // home: between the hero and the services stage, the orca keeps swimming beside the copy
        rect = escort;
        opacity = 0; // the video orca escorts the reader
      } else {
        // after the services (or on pages without a hero) the orca rests so it never
        // doubles up with the designs below
        rect = s.lastRect;
        opacity = 0;
      }
    }
    if (!rect || !shown()) opacity = 0;

    // ── switch target: the dots burst and re-form ──
    if (key !== s.key) {
      s.key = key;
      s.target = getTarget(key, n);
      s.settled = false;
      if (!reduced) s.burst = 0.45;
    }
    // the home orca swims behind the page (z −5, above the OceanBackdrop at −10); icons and
    // page-hero forms draw in front, above the sticky services card (z-20) and hero backgrounds
    if (front !== s.front) {
      s.front = front;
      const layer = gl.domElement.closest<HTMLElement>("[data-ocean-morph]");
      if (layer) layer.style.zIndex = front ? "25" : "";
    }
    const target = (s.target ??= getTarget(s.key, n));

    // pause entirely while invisible; resume on the next scroll
    s.opacity += (opacity - s.opacity) * (reduced ? 1 : 1 - Math.exp(-5 * Math.min(delta, 0.25)));
    u.uOpacity.value = s.opacity;
    if (opacity === 0 && s.opacity < 0.004) {
      s.hiddenFor += delta;
      if (s.hiddenFor > 0.4 && !reduced) {
        s.hiddenFor = 0;
        setFrameloop("never");
        // wake on scroll/resize, or when an anchor comes into view some other way
        // (layout settling after load, route restore, in-page jumps)
        const visible = () => {
          const vh = window.innerHeight;
          const hb = pick('[data-morph="hero"]')?.getBoundingClientRect();
          const zb = pick('[data-morph-zone="services"]')?.getBoundingClientRect();
          const ob = pick('[data-morph="icon"]')?.getBoundingClientRect();
          return shown() && ((hb && hb.bottom > vh * 0.14 && hb.top < vh) || (zb && zb.top < vh && zb.bottom > 0) || (ob && ob.bottom > 0 && ob.top < vh));
        };
        const wake = () => {
          window.removeEventListener("scroll", wake);
          window.removeEventListener("resize", wake);
          clearInterval(poll);
          setFrameloop("always");
        };
        const poll = window.setInterval(() => visible() && wake(), 700);
        window.addEventListener("scroll", wake, { passive: true });
        window.addEventListener("resize", wake);
      }
      return;
    }
    s.hiddenFor = 0;

    // ── morph positions, tones and normals toward the target ──
    if (!s.settled) {
      const k = reduced ? 1 : 1 - Math.exp(-3.4 * Math.min(delta, 0.25));
      const pa = geometry.getAttribute("position") as THREE.BufferAttribute;
      const ta = geometry.getAttribute("aTone") as THREE.BufferAttribute;
      const sa = geometry.getAttribute("aScale") as THREE.BufferAttribute;
      const SC = sa.array as Float32Array;
      const na = geometry.getAttribute("aNormal") as THREE.BufferAttribute;
      const P = pa.array as Float32Array, T = ta.array as Float32Array, N = na.array as Float32Array;
      let maxD = 0;
      for (let i = 0; i < P.length; i++) {
        const d = target.pos[i] - P[i];
        P[i] += d * k;
        N[i] += (target.normal[i] - N[i]) * k;
        const ad = d < 0 ? -d : d;
        if (ad > maxD) maxD = ad;
      }
      for (let i = 0; i < T.length; i++) {
        T[i] += (target.tone[i] - T[i]) * k;
        SC[i] += ((target.scale ? target.scale[i] : 1) - SC[i]) * k;
      }
      pa.needsUpdate = ta.needsUpdate = sa.needsUpdate = na.needsUpdate = true;
      if (maxD < 0.002) s.settled = true;
    }
    s.burst *= reduced ? 0 : Math.exp(-2.2 * Math.min(delta, 0.25));
    u.uScatter.value = s.burst;
    const isOrca = key === "orca";
    u.uSwim.value += ((isOrca && !reduced ? 1 : 0) - u.uSwim.value) * 0.06;
    (["uColorA", "uColorB", "uColorC"] as const).forEach((name, i) => u[name].value.lerp(tmp.set(colors[i]), reduced ? 1 : 0.05));

    // ── fit the form into its anchor rectangle (screen px → world units) ──
    const g = group.current;
    if (g && rect) {
      s.lastRect = rect;
      const worldH = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z;
      const k = worldH / H;
      const sc = Math.min((rect.width * k * fit) / target.w, (rect.height * k * fit) / target.h);
      const x = (rect.left + rect.width / 2 - W / 2) * k - target.cx * sc;
      const y = -(rect.top + rect.height / 2 - H / 2) * k - target.cy * sc;
      const e = s.first || reduced ? 1 : 1 - Math.exp(-4 * Math.min(delta, 0.25));
      s.first = false;
      g.scale.setScalar(g.scale.x + (sc - g.scale.x) * e);
      g.position.x += (x + (isOrca ? Math.sin(t * 0.3) * 0.08 * sc : 0) - g.position.x) * e;
      g.position.y += (y + (isOrca ? Math.sin(t * 0.6) * 0.06 * sc : 0) - g.position.y) * e;
      const px = pointer.x, py = pointer.y;
      // the orca holds a clean side view (like the artwork) and only sways / follows the mouse a little
      const rx = isOrca ? 0.03 + Math.sin(t * 0.45) * 0.03 : -py * 0.25;
      const ry = isOrca ? -0.06 - px * 0.18 + Math.sin(t * 0.21) * 0.05 : Math.sin(t * 0.7) * 0.35 + px * 0.35;
      const rz = isOrca ? 0.03 + py * 0.08 + Math.sin(t * 0.9) * 0.02 : 0;
      const re = reduced ? 1 : 0.04;
      g.rotation.x += (rx - g.rotation.x) * re;
      g.rotation.y += (ry - g.rotation.y) * re;
      g.rotation.z += (rz - g.rotation.z) * re;
    }

    // pointer in view space for the repel field
    const halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z;
    const halfW = halfH * (W / H);
    const m = u.uMouse.value as THREE.Vector2;
    m.x += ((pointer.active ? pointer.x * halfW : 99) - m.x) * 0.12;
    m.y += ((pointer.active ? pointer.y * halfH : 99) - m.y) * 0.12;
  });

  return (
    <group ref={group}>
      <points geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
}

/** The hero's water (plexus constellation + dust), scrolling away with the hero. */
function HeroWater({ mobile, n }: { mobile: boolean; n: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame((state) => {
    const el = g.current;
    if (!el) return;
    const h = pick('[data-morph="hero"]')?.getBoundingClientRect();
    el.visible = !!h && h.bottom > 0;
    if (!h) return;
    // px → world units at the constellation's depth (z ≈ −3, i.e. 1.5× the focal plane)
    const k = (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z) / state.size.height;
    el.position.y = -h.top * k * 1.5;
  });
  return (
    <group ref={g}>
      <Constellation count={mobile ? 30 : 60} width={mobile ? 7 : 16} height={mobile ? 12 : 9} />
      <Dust count={n} color="#7dd3fc" />
    </group>
  );
}

/** Builds the remaining icon targets in idle time so a service switch never hitches. */
function usePrewarm(n: number) {
  useEffect(() => {
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 120));
    const cic = window.cancelIdleCallback ?? window.clearTimeout;
    const keys = iconKeys.map((k) => `icon:${k}`);
    let id = 0;
    const next = () => {
      const k = keys.shift();
      if (!k) return;
      getTarget(k, n);
      id = ric(next) as number;
    };
    id = ric(next) as number;
    return () => cic(id);
  }, [n]);
}

export default function OceanMorph() {
  const q = useMemo(() => getQuality(), []);
  const count = q.mobile ? 6500 : Math.round(13000 * Math.max(q.factor, 0.6));
  useEffect(() => bindPointer(), []);
  usePrewarm(count);
  const hasHero = useMemo(() => typeof document !== "undefined" && !!document.querySelector('[data-morph="hero"]'), []);
  return (
    <div aria-hidden data-ocean-morph className="pointer-events-none fixed inset-0 -z-[5]">
      <Canvas
        dpr={[1, q.mobile ? 1.5 : 1.75]}
        frameloop={q.reduced ? "demand" : "always"}
        camera={{ fov: FOV, position: [0, 0, CAM_Z], near: 0.1, far: 50 }}
        gl={{ antialias: false, alpha: true, powerPreference: "high-performance", stencil: false, depth: false }}
        // R3F gives its wrapper pointer-events:auto; this layer can sit above the page (icons),
        // so it must never swallow clicks meant for the links underneath
        style={{ pointerEvents: "none" }}
      >
        {hasHero && <HeroWater mobile={q.mobile} n={Math.round(500 * q.factor)} />}
        <Cloud n={count} size={q.mobile ? 22 : 25} reduced={q.reduced} />
      </Canvas>
    </div>
  );
}
