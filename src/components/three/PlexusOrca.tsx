"use client";
/* eslint-disable react-hooks/immutability -- three.js materials/geometry are imperative objects mutated every frame inside R3F's useFrame; that is the intended pattern and never affects React render output. */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { pointer } from "./pointer";
import { buildPlexusOrca, mulberry32 } from "./orcaMesh";

/*
 * The brand orca as a low-poly "plexus" sculpture (the look of the ORCAWEB artwork):
 * translucent faceted faces, a fine wireframe, glowing nodes on every vertex and
 * sparkles inside the skin, with the white eye patch, jaw, belly and flank markings.
 * Built procedurally (no model download) and animated with a tail-stroke swim.
 */

/* ───────────────────────── shaders ───────────────────────── */

const SWIM = /* glsl */ `
uniform float uTime;
uniform float uSwim;
vec3 swim(vec3 p){
  float w = smoothstep(0.9, -2.9, p.x);
  p.y += sin(p.x * 1.25 + uTime * 2.1) * 0.2 * w * w * uSwim;
  p.y += sin(uTime * 2.1 + 1.4) * 0.022 * (1.0 - w) * uSwim;
  return p;
}
// 1 when the surface faces the camera; fins (zero normal) always count as facing
float facingOf(vec3 n, vec3 viewPos){
  if (dot(n, n) < 0.01) return 1.0;
  vec3 vn = normalize(normalMatrix * n);
  return smoothstep(-0.25, 0.25, dot(vn, normalize(-viewPos)));
}`;

const faceVert = /* glsl */ `
${SWIM}
attribute float aTone;
attribute float aRand;
varying float vTone;
varying float vRand;
varying float vFres;
varying float vFacing;
void main(){
  vec3 p = swim(position);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vFacing = facingOf(normal, mv.xyz);
  vFres = dot(normal, normal) < 0.01 ? 0.35 : 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
  vTone = aTone;
  vRand = aRand;
  gl_Position = projectionMatrix * mv;
}`;

const faceFrag = /* glsl */ `
uniform vec3 uDeep;
uniform vec3 uCyan;
uniform vec3 uMark;
uniform float uOpacity;
varying float vTone;
varying float vRand;
varying float vFres;
varying float vFacing;
void main(){
  vec3 base = mix(uDeep, uCyan, clamp(vRand * 0.55 + vFres * 0.75, 0.0, 1.0));
  vec3 col = mix(base, uMark, vTone * 0.85);
  float a = mix(0.2 + vRand * 0.14 + vFres * 0.35, 0.55 + vRand * 0.12, vTone);
  a *= mix(0.22, 1.0, vFacing) * uOpacity;
  gl_FragColor = vec4(col, a);
}`;

const lineVert = /* glsl */ `
${SWIM}
attribute float aTone;
varying float vA;
varying float vTone;
void main(){
  vec3 p = swim(position);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vA = mix(0.12, 1.0, facingOf(normal, mv.xyz));
  vTone = aTone;
  gl_Position = projectionMatrix * mv;
}`;

const lineFrag = /* glsl */ `
uniform vec3 uLine;
uniform float uOpacity;
varying float vA;
varying float vTone;
void main(){
  gl_FragColor = vec4(mix(uLine, vec3(1.0), vTone * 0.4), (0.26 + vTone * 0.12) * vA * uOpacity);
}`;

const pointVert = /* glsl */ `
${SWIM}
uniform float uSize;
uniform float uPixelRatio;
uniform vec2 uMouse;
attribute float aRand;
varying float vA;
varying float vGlow;
void main(){
  vec3 p = swim(position);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec2 d = mv.xy - uMouse;
  vGlow = exp(-dot(d, d) * 2.2);
  float tw = 0.55 + 0.45 * sin(uTime * (1.2 + aRand * 2.0) + aRand * 50.0);
  vA = mix(0.1, 1.0, facingOf(normal, mv.xyz)) * tw;
  gl_PointSize = uSize * uPixelRatio * (0.5 + aRand) * (1.0 + vGlow * 0.8) / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const pointFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vA;
varying float vGlow;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = pow(smoothstep(0.5, 0.0, d), 1.6) * vA * uOpacity;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColor * (1.0 + vGlow * 1.5), a);
}`;

function geo(pos: Float32Array, normal: Float32Array, extra: Record<string, [Float32Array, number]>) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  for (const [k, [arr, size]] of Object.entries(extra)) g.setAttribute(k, new THREE.BufferAttribute(arr, size));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
  return g;
}

export type PlexusOrcaProps = {
  /** "hero": large on the right (desktop) or across the top (narrow screens); "center": fill the frame */
  layout?: "hero" | "center";
  rotation?: [number, number, number];
  swim?: boolean;
  /** follow the pointer (turn + drift) */
  follow?: boolean;
  /** 0..1 external drive (scroll): the orca swims off and fades */
  scatterRef?: React.RefObject<number>;
  intro?: boolean;
};

// model bounds: x −3.0…2.3 (nose), y −1.6 (pectoral tip)…1.9 (fin tip)
const MODEL_W = 5.3;
const MODEL_H = 3.5;
const MODEL_CX = -0.35;
const MODEL_CY = 0.15;

export function PlexusOrca({
  layout = "center",
  rotation = [0, 0, 0],
  swim = true,
  follow = true,
  scatterRef,
  intro = true,
}: PlexusOrcaProps) {
  const group = useRef<THREE.Group>(null);
  const { gl, camera } = useThree();
  const fade = useRef(intro ? 0 : 1);

  const { faces, edges, nodes, sparkles, mats } = useMemo(() => {
    const d = buildPlexusOrca();
    const pr = Math.min(gl.getPixelRatio(), 2);
    const shared = { uTime: { value: 0 }, uSwim: { value: swim ? 1 : 0 }, uOpacity: { value: 0 } };
    const base = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;
    const mouse = { value: new THREE.Vector2(99, 99) };
    const faceMat = new THREE.ShaderMaterial({
      ...base,
      side: THREE.DoubleSide,
      vertexShader: faceVert,
      fragmentShader: faceFrag,
      uniforms: {
        ...shared,
        uDeep: { value: new THREE.Color("#0d5a9c") },
        uCyan: { value: new THREE.Color("#4fd4ff") },
        uMark: { value: new THREE.Color("#dff9ff") },
      },
    });
    const lineMat = new THREE.ShaderMaterial({
      ...base,
      vertexShader: lineVert,
      fragmentShader: lineFrag,
      uniforms: { ...shared, uLine: { value: new THREE.Color("#7fdcff") } },
    });
    const nodeMat = new THREE.ShaderMaterial({
      ...base,
      vertexShader: pointVert,
      fragmentShader: pointFrag,
      uniforms: { ...shared, uSize: { value: 26 }, uPixelRatio: { value: pr }, uMouse: mouse, uColor: { value: new THREE.Color("#e6fbff") } },
    });
    const sparkMat = new THREE.ShaderMaterial({
      ...base,
      vertexShader: pointVert,
      fragmentShader: pointFrag,
      uniforms: { ...shared, uSize: { value: 11 }, uPixelRatio: { value: pr }, uMouse: mouse, uColor: { value: new THREE.Color("#9eeaff") } },
    });
    return {
      faces: geo(d.faces.pos, d.faces.normal, { aTone: [d.faces.tone, 1], aRand: [d.faces.rand, 1] }),
      edges: geo(d.edges.pos, d.edges.normal, { aTone: [d.edges.tone, 1] }),
      nodes: geo(d.nodes.pos, d.nodes.normal, { aRand: [d.nodes.rand, 1] }),
      sparkles: geo(d.sparkles.pos, d.sparkles.normal, { aRand: [d.sparkles.rand, 1] }),
      mats: { faceMat, lineMat, nodeMat, sparkMat, shared, mouse },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- built once; uniforms are driven imperatively
  }, []);

  useEffect(() => {
    mats.shared.uSwim.value = swim ? 1 : 0;
  }, [mats, swim]);

  useEffect(
    () => () => {
      [faces, edges, nodes, sparkles].forEach((g) => g.dispose());
      [mats.faceMat, mats.lineMat, mats.nodeMat, mats.sparkMat].forEach((m) => m.dispose());
    },
    [faces, edges, nodes, sparkles, mats],
  );

  useFrame((state, delta) => {
    const { viewport, size } = state;
    const dt = Math.min(delta, 1 / 20);
    const s = mats.shared;
    s.uTime.value += dt;
    // fade in on real time, so a throttled tab never stalls mid-intro
    if (fade.current < 1) fade.current = Math.min(1, fade.current + Math.min(delta, 0.5) * 0.7);
    const scatter = scatterRef?.current ?? 0;
    s.uOpacity.value = (1 - Math.pow(1 - fade.current, 3)) * (1 - Math.min(1, scatter * 1.1));

    const g = group.current;
    if (g) {
      // fit the orca to the frame for the current layout
      const vw = viewport.width;
      const vh = viewport.height;
      let sc: number, cx: number, cy: number;
      if (layout === "hero") {
        // the hero reserves a band above the centred copy (Hero.tsx: nav + 2rem + 34svh, 38svh on lg)
        const ih = window.innerHeight;
        const bandPx = ih * (size.width >= 1024 ? 0.38 : 0.34);
        const centerPx = 76 + 32 + bandPx / 2;
        const pxToWorld = vh / size.height;
        sc = Math.min((vw * (size.width >= 1024 ? 0.6 : 0.94)) / MODEL_W, (bandPx * 0.95 * pxToWorld) / MODEL_H);
        cx = 0;
        cy = vh / 2 - centerPx * pxToWorld;
      } else {
        sc = Math.min((vw * 0.86) / MODEL_W, (vh * 0.8) / MODEL_H);
        cx = 0;
        cy = 0;
      }
      const position = [cx - MODEL_CX * sc, cy - MODEL_CY * sc];
      if (g.userData.fitted) g.scale.setScalar(g.scale.x + (sc - g.scale.x) * 0.1);
      else {
        g.scale.setScalar(sc);
        g.position.set(position[0], position[1], 0);
        g.userData.fitted = true;
      }
      const t = s.uTime.value;
      const k = 0.03;
      const px = follow ? pointer.x : 0;
      const py = follow ? pointer.y : 0;
      g.rotation.y += (rotation[1] - px * 0.45 + Math.sin(t * 0.21) * 0.08 - g.rotation.y) * k;
      g.rotation.z += (rotation[2] + py * 0.22 + Math.sin(t * 0.9) * 0.03 - g.rotation.z) * k;
      g.rotation.x += (rotation[0] + Math.sin(t * 0.45) * 0.05 - g.rotation.x) * k;
      // scroll: the orca surges forward and out of frame
      const tx = position[0] + (Math.sin(t * 0.3) * 0.15 + px * 0.25) * sc + scatter * vw * 0.5;
      const ty = position[1] + (Math.sin(t * 0.6) * 0.1 + py * 0.15) * sc + scatter * vh * 0.15;
      g.position.x += (tx - g.position.x) * k * 1.5;
      g.position.y += (ty - g.position.y) * k * 1.5;
    }

    // pointer in view space for the node glow
    const persp = camera as THREE.PerspectiveCamera;
    const halfH = Math.tan(THREE.MathUtils.degToRad(persp.fov / 2)) * camera.position.z;
    const halfW = halfH * (viewport.aspect || size.width / size.height || 1);
    const m = mats.mouse.value;
    m.x += ((pointer.active ? pointer.x * halfW : 99) - m.x) * 0.12;
    m.y += ((pointer.active ? pointer.y * halfH : 99) - m.y) * 0.12;
  });

  return (
    <group ref={group} rotation={rotation}>
      <mesh geometry={faces} material={mats.faceMat} frustumCulled={false} />
      <lineSegments geometry={edges} material={mats.lineMat} frustumCulled={false} />
      <points geometry={sparkles} material={mats.sparkMat} frustumCulled={false} />
      <points geometry={nodes} material={mats.nodeMat} frustumCulled={false} />
    </group>
  );
}

/** The artwork's background: slow-drifting nodes joined by faint lines when they come close. */
export function Constellation({ count = 60, width = 16, height = 9, z = -3 }: { count?: number; width?: number; height?: number; z?: number }) {
  const group = useRef<THREE.Group>(null);
  const data = useMemo(() => {
    const rnd = mulberry32(99);
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      pos.set([(rnd() - 0.5) * width, (rnd() - 0.5) * height, z + (rnd() - 0.5) * 2], i * 3);
      vel.set([(rnd() - 0.5) * 0.12, (rnd() - 0.5) * 0.08], i * 2);
    }
    const maxSeg = count * 8;
    const segPos = new Float32Array(maxSeg * 6);
    const segA = new Float32Array(maxSeg * 2);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(segPos, 3));
    lineGeo.setAttribute("aA", new THREE.BufferAttribute(segA, 1));
    const pointGeo = new THREE.BufferGeometry();
    pointGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const lineMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(0.36, 0.78, 0.95, vA * 0.28); }`,
    });
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const x = c.getContext("2d")!;
    const grd = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.35, "rgba(255,255,255,0.35)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = grd;
    x.fillRect(0, 0, 32, 32);
    const pointMat = new THREE.PointsMaterial({
      size: 0.13,
      map: new THREE.CanvasTexture(c),
      color: "#6fd3ff",
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { pos, vel, segPos, segA, maxSeg, lineGeo, pointGeo, lineMat, pointMat };
  }, [count, width, height, z]);

  useEffect(
    () => () => {
      data.lineGeo.dispose();
      data.pointGeo.dispose();
      data.lineMat.dispose();
      data.pointMat.dispose();
    },
    [data],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 20);
    const { pos, vel, segPos, segA, maxSeg } = data;
    const hx = width / 2;
    const hy = height / 2;
    for (let i = 0; i < count; i++) {
      pos[i * 3] += vel[i * 2] * dt;
      pos[i * 3 + 1] += vel[i * 2 + 1] * dt;
      if (Math.abs(pos[i * 3]) > hx) vel[i * 2] *= -1;
      if (Math.abs(pos[i * 3 + 1]) > hy) vel[i * 2 + 1] *= -1;
    }
    let s = 0;
    const maxD = 2.1;
    for (let i = 0; i < count && s < maxSeg; i++)
      for (let j = i + 1; j < count && s < maxSeg; j++) {
        const dx = pos[i * 3] - pos[j * 3];
        const dy = pos[i * 3 + 1] - pos[j * 3 + 1];
        const d = Math.hypot(dx, dy);
        if (d > maxD) continue;
        segPos.set([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]], s * 6);
        segA[s * 2] = segA[s * 2 + 1] = 1 - d / maxD;
        s++;
      }
    data.lineGeo.setDrawRange(0, s * 2);
    (data.lineGeo.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    (data.lineGeo.getAttribute("aA") as THREE.BufferAttribute).needsUpdate = true;
    (data.pointGeo.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    const g = group.current;
    if (g) {
      g.position.x += (pointer.x * 0.25 - g.position.x) * 0.03;
      g.position.y += (pointer.y * 0.15 - g.position.y) * 0.03;
    }
  });

  return (
    <group ref={group}>
      <lineSegments geometry={data.lineGeo} material={data.lineMat} frustumCulled={false} />
      <points geometry={data.pointGeo} material={data.pointMat} frustumCulled={false} />
    </group>
  );
}
