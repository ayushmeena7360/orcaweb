"use client";
/* eslint-disable react-hooks/immutability -- three.js geometry/material are imperative objects mutated every frame inside R3F's useFrame; that is the intended pattern and never affects React render output. */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getNormals, getShape, getTones, type ShapeName } from "./shapes";
import { pointer } from "./pointer";

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const vertex = /* glsl */ `
uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
uniform float uNoise;
uniform float uScatter;
uniform vec2 uMouse;
uniform float uRepel;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform vec3 uMark;
uniform float uSwim;
attribute float aRand;
attribute float aTone;
attribute vec3 aNormal;
varying vec3 vColor;
varying float vAlpha;
${NOISE}
void main(){
  vec3 p = position;
  // swimming: a vertical body wave that grows toward the tail and travels nose → flukes
  float tailW = smoothstep(0.9, -2.9, p.x);
  p.y += sin(p.x * 1.25 + uTime * 2.3) * 0.22 * tailW * tailW * uSwim;
  p.y += sin(uTime * 2.3 + 1.4) * 0.025 * (1.0 - tailW) * uSwim;
  float n = snoise(p * 0.75 + vec3(uTime * 0.12));
  vec3 dir = normalize(p + 0.0001);
  p += dir * n * uNoise;
  p += dir * uScatter * (1.5 + aRand * 5.0);
  p.y += sin(uTime * 0.6 + aRand * 6.2831) * 0.025;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec2 d = mv.xy - uMouse;
  float f = exp(-dot(d, d) * 3.0) * uRepel;
  mv.xy += normalize(d + 0.0001) * f * 0.45;
  gl_Position = projectionMatrix * mv;
  float twinkle = 0.65 + 0.35 * sin(uTime * 1.8 + aRand * 40.0);
  gl_PointSize = uSize * uPixelRatio * (0.45 + aRand * 0.9) * twinkle / -mv.z;
  float h = clamp(p.y * 0.3 + 0.5, 0.0, 1.0);
  vec3 c = mix(uColorA, uColorB, h);
  c = mix(c, uColorC, smoothstep(0.75, 1.0, aRand));
  // solid read: surface particles facing away from the camera fade (fins have no normal and always show)
  float facing = 1.0;
  if (dot(aNormal, aNormal) > 0.01) facing = smoothstep(-0.45, 0.3, normalize(normalMatrix * aNormal).z);
  c = mix(c, uMark, aTone * facing);
  vColor = c * (1.0 + f * 1.5 + max(n, 0.0) * 0.6);
  vAlpha = (1.0 - uScatter * 0.85) * smoothstep(-14.0, -3.0, mv.z) * mix(0.16, 1.0, max(facing, uScatter));
}`;

const fragment = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a = pow(a, 1.8) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * 1.35, a);
}`;

export type ParticleShapeProps = {
  shape: ShapeName;
  count?: number;
  size?: number;
  colors?: [string, string, string];
  noise?: number;
  rotationSpeed?: number;
  tilt?: number;
  scale?: number;
  repel?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  /** animate in from a scattered state on mount */
  intro?: boolean;
  /** glide and turn toward the pointer instead of spinning, with a tail-stroke body wave */
  swim?: boolean;
  /** colour of marking particles (shapes with tones, e.g. the orca's white patches) */
  markColor?: string;
  /** 0..1 external drive (e.g. scroll) that scatters the cloud */
  scatterRef?: React.RefObject<number>;
  morphSpeed?: number;
};

export function ParticleShape({
  shape,
  count = 6000,
  size = 34,
  colors = ["#0369a1", "#22d3ee", "#60a5fa"],
  noise = 0.12,
  rotationSpeed = 0.08,
  tilt = 0.25,
  scale = 1,
  repel = 0.6,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  intro = true,
  scatterRef,
  morphSpeed = 2.2,
  swim = false,
  markColor = "#e6fbff",
}: ParticleShapeProps) {
  const group = useRef<THREE.Group>(null);
  const points = useRef<THREE.Points>(null);
  const { gl, camera, viewport } = useThree();
  const settled = useRef(false);
  const introT = useRef(intro ? 1 : 0);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(getShape(shape, count).slice(), 3));
    const r = new Float32Array(count);
    for (let i = 0; i < count; i++) r[i] = ((i * 9301 + 49297) % 233280) / 233280;
    g.setAttribute("aRand", new THREE.BufferAttribute(r, 1));
    g.setAttribute("aNormal", new THREE.BufferAttribute(getNormals(shape, count)?.slice() ?? new Float32Array(count * 3), 3));
    g.setAttribute("aTone", new THREE.BufferAttribute(getTones(shape, count)?.slice() ?? new Float32Array(count), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- geometry is created once; shape changes morph in useFrame
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: size },
          uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
          uNoise: { value: noise },
          uScatter: { value: intro ? 1 : 0 },
          uMouse: { value: new THREE.Vector2(9, 9) },
          uRepel: { value: repel },
          uColorA: { value: new THREE.Color(colors[0]) },
          uColorB: { value: new THREE.Color(colors[1]) },
          uColorC: { value: new THREE.Color(colors[2]) },
          uMark: { value: new THREE.Color(markColor) },
          uSwim: { value: swim ? 1 : 0 },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- uniforms are updated imperatively below
    [],
  );

  useEffect(() => {
    material.uniforms.uSize.value = size;
    material.uniforms.uNoise.value = noise;
    material.uniforms.uRepel.value = repel;
    material.uniforms.uColorA.value.set(colors[0]);
    material.uniforms.uColorB.value.set(colors[1]);
    material.uniforms.uColorC.value.set(colors[2]);
    material.uniforms.uMark.value.set(markColor);
    material.uniforms.uSwim.value = swim ? 1 : 0;
  }, [material, size, noise, repel, colors, markColor, swim]);

  useEffect(() => {
    settled.current = false;
    const attr = geometry.getAttribute("aTone") as THREE.BufferAttribute;
    (attr.array as Float32Array).set(getTones(shape, count) ?? new Float32Array(count));
    attr.needsUpdate = true;
    const nrm = geometry.getAttribute("aNormal") as THREE.BufferAttribute;
    (nrm.array as Float32Array).set(getNormals(shape, count) ?? new Float32Array(count * 3));
    nrm.needsUpdate = true;
  }, [shape, geometry, count]);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 20);
    const u = material.uniforms;
    u.uTime.value += dt;

    // entrance: particles condense from a scattered nebula
    // uses real (unclamped) time so a slow or throttled device never gets stuck mid-intro
    if (introT.current > 0) introT.current = Math.max(0, introT.current - Math.min(delta, 0.5) * 0.55);
    const ease = 1 - Math.pow(1 - introT.current, 3);
    u.uScatter.value = ease * 1 + (scatterRef?.current ?? 0);

    // morph toward target shape (CPU lerp, stops once converged)
    if (!settled.current) {
      const target = getShape(shape, count);
      const attr = geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const k = 1 - Math.exp(-morphSpeed * dt);
      let maxDiff = 0;
      for (let i = 0; i < arr.length; i++) {
        const diff = target[i] - arr[i];
        arr[i] += diff * k;
        const ad = diff < 0 ? -diff : diff;
        if (ad > maxDiff) maxDiff = ad;
      }
      attr.needsUpdate = true;
      if (maxDiff < 0.002) settled.current = true;
    }

    // mouse: subtle tilt + local repel field in view space
    const g = group.current;
    if (g && swim) {
      // glide: slow figure-eight drift, bank and turn toward the pointer
      const t = u.uTime.value;
      const ease = 0.025;
      const ty = rotation[1] + pointer.x * 0.5 + Math.sin(t * 0.21) * 0.12;
      const tz = rotation[2] + pointer.y * 0.32 + Math.sin(t * 0.9) * 0.04;
      const tx = rotation[0] + Math.sin(t * 0.45) * 0.07 - pointer.x * 0.14;
      g.rotation.y += (ty - g.rotation.y) * ease;
      g.rotation.z += (tz - g.rotation.z) * ease;
      g.rotation.x += (tx - g.rotation.x) * ease;
      const px = position[0] + Math.sin(t * 0.3) * 0.22 + pointer.x * 0.3;
      const py = position[1] + Math.sin(t * 0.6) * 0.14 + pointer.y * 0.18;
      g.position.x += (px - g.position.x) * ease;
      g.position.y += (py - g.position.y) * ease;
    } else if (g) {
      g.rotation.y += dt * rotationSpeed;
      const tx = rotation[0] + -pointer.y * tilt;
      const tz = rotation[2] + pointer.x * tilt * 0.4;
      g.rotation.x += (tx - g.rotation.x) * 0.04;
      g.rotation.z += (tz - g.rotation.z) * 0.04;
    }
    const camZ = camera.position.z;
    const persp = camera as THREE.PerspectiveCamera;
    const halfH = Math.tan(THREE.MathUtils.degToRad(persp.fov / 2)) * camZ;
    const halfW = halfH * (viewport.aspect || 1);
    const m = u.uMouse.value as THREE.Vector2;
    const mx = pointer.active ? pointer.x * halfW : 99;
    const my = pointer.active ? pointer.y * halfH : 99;
    m.x += (mx - m.x) * 0.12;
    m.y += (my - m.y) * 0.12;
    void state;
  });

  return (
    <group ref={group} position={position} rotation={rotation} scale={scale}>
      <points ref={points} geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
}
