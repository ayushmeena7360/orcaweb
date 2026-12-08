"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { bindPointer } from "./pointer";

export type Quality = { factor: number; mobile: boolean; reduced: boolean };

export function getQuality(): Quality {
  if (typeof window === "undefined") return { factor: 1, mobile: false, reduced: false };
  const mobile = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  let factor = mobile ? 0.42 : 1;
  if (mem <= 4 || cores <= 4) factor *= 0.7;
  return { factor, mobile, reduced };
}

/**
 * A WebGL canvas that:
 *  - mounts only when it nears the viewport (lazy, keeps three.js off the critical path)
 *  - stops its render loop entirely while off-screen or the tab is hidden
 *  - renders a single still frame for prefers-reduced-motion
 */
export function Stage({
  children,
  className = "",
  cameraZ = 6,
  fov = 45,
  eager = false,
}: {
  children: (q: Quality) => React.ReactNode;
  className?: string;
  cameraZ?: number;
  fov?: number;
  eager?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(eager);
  const [visible, setVisible] = useState(eager);
  const [quality, setQuality] = useState<Quality | null>(null);

  useEffect(() => {
    bindPointer();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read device capabilities once on the client
    setQuality(getQuality());
    const el = host.current;
    if (!el) return;
    const near = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setMounted(true);
      },
      { rootMargin: "400px 0px" },
    );
    const onScreen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "60px 0px" });
    near.observe(el);
    onScreen.observe(el);
    return () => {
      near.disconnect();
      onScreen.disconnect();
    };
  }, []);

  const frameloop = !quality || quality.reduced ? "demand" : visible ? "always" : "never";

  return (
    <div ref={host} className={className} aria-hidden="true">
      {mounted && quality && (
        <Canvas
          frameloop={frameloop}
          dpr={[1, quality.mobile ? 1.5 : 1.75]}
          camera={{ position: [0, 0, cameraZ], fov }}
          gl={{ antialias: false, alpha: true, powerPreference: "high-performance", stencil: false, depth: false }}
          style={{ pointerEvents: "none" }}
        >
          {children(quality)}
        </Canvas>
      )}
    </div>
  );
}
