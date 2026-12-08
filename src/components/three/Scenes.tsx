"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { ParticleShape } from "./ParticleShape";
import { Constellation, PlexusOrca } from "./PlexusOrca";
import { pointer } from "./pointer";
import type { ShapeName } from "./shapes";
import { Stage } from "./Stage";

/** Sparse drifting plankton for atmospheric depth. */
export function Dust({ count = 700, spread = 14, color = "#7dd3fc" }: { count?: number; spread?: number; color?: string }) {
  const ref = useRef<THREE.Points>(null);
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    let s = 42;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) p.set([(r() - 0.5) * spread, (r() - 0.5) * spread * 0.6, (r() - 0.8) * spread * 0.6], i * 3);
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const x = c.getContext("2d")!;
    const grd = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = grd;
    x.fillRect(0, 0, 32, 32);
    const m = new THREE.PointsMaterial({
      size: 0.045,
      map: new THREE.CanvasTexture(c),
      color,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geometry: g, material: m };
  }, [count, spread, color]);

  useFrame((_, d) => {
    const p = ref.current;
    if (!p) return;
    p.rotation.y += d * 0.012;
    p.position.x += (pointer.x * 0.35 - p.position.x) * 0.03;
    p.position.y += (pointer.y * 0.2 - p.position.y) * 0.03;
  });
  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
}

export type SceneVariant = "hero" | "morph" | "orca" | "process" | "cta" | "single";

export type SceneProps = {
  variant: SceneVariant;
  shape?: ShapeName;
  colors?: [string, string, string];
  className?: string;
  scatterRef?: React.RefObject<number>;
  eager?: boolean;
};

const brand: [string, string, string] = ["#075985", "#22d3ee", "#60a5fa"];

export default function Scene({ variant, shape = "sphere", colors = brand, className, scatterRef, eager }: SceneProps) {
  return (
    <Stage className={className} eager={eager} cameraZ={variant === "orca" ? 7 : 6}>
      {(q) => {
        const intro = !q.reduced;
        const n = (base: number) => Math.round(base * q.factor);
        switch (variant) {
          case "hero":
            // the orca itself is drawn by the page-wide OceanMorph layer; this is its water
            return (
              <>
                <Constellation count={q.mobile ? 30 : 60} width={q.mobile ? 7 : 16} height={q.mobile ? 12 : 9} />
                <Dust count={n(500)} color="#7dd3fc" />
              </>
            );
          case "orca":
            return (
              <>
                <Constellation count={q.mobile ? 24 : 40} width={12} height={9} />
                <PlexusOrca layout="center" rotation={[0.12, -0.25, 0.14]} intro={intro} />
                <Dust count={n(300)} spread={10} color="#7dd3fc" />
              </>
            );
          case "process":
            return (
              <ParticleShape
                shape="helix"
                count={n(6000)}
                size={28}
                colors={["#0c4a6e", "#22d3ee", "#38bdf8"]}
                noise={0.08}
                rotationSpeed={0.25}
                rotation={[0, 0, 0.5]}
                intro={intro}
                scatterRef={scatterRef}
              />
            );
          case "cta":
            return (
              <>
                <ParticleShape
                  shape="vortex"
                  count={n(12000)}
                  size={30}
                  colors={["#0369a1", "#a5f3fc", "#3b82f6"]}
                  noise={0.1}
                  rotationSpeed={0.22}
                  tilt={0.15}
                  scale={q.mobile ? 0.9 : 1.25}
                  rotation={[0.95, 0, 0]}
                  intro={intro}
                />
                <Dust count={n(500)} />
              </>
            );
          case "single":
            return (
              <ParticleShape shape={shape} count={n(5000)} size={30} colors={colors} noise={0.1} rotationSpeed={0.18} intro={intro} />
            );
          case "morph":
          default:
            return (
              <ParticleShape
                shape={shape}
                count={n(8000)}
                size={30}
                colors={colors}
                noise={0.1}
                rotationSpeed={0.15}
                scale={q.mobile ? 0.85 : 1}
                intro={intro}
              />
            );
        }
      }}
    </Stage>
  );
}
