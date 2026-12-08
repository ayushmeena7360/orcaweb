"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { splashRemaining } from "@/lib/gsap";
import type { SceneProps } from "./Scenes";

/**
 * three.js + R3F are code-split out of the initial bundle and loaded client-side
 * only. Until they arrive, the CSS glow behind each scene carries the look.
 */
const Scene = dynamic(() => import("./Scenes"), { ssr: false, loading: () => null });

export function LazyScene(props: SceneProps) {
  return <Scene {...props} />;
}

const OceanMorph = dynamic(() => import("./OceanMorph"), { ssr: false, loading: () => null });

/**
 * Page-wide particle layer (orca → service icons). Its three.js chunk and WebGL setup are the
 * heaviest work on the page, so they start only once the first-load splash has lifted and the
 * browser is idle; the dots then gather into the orca instead of freezing the intro.
 */
export function OceanMorphLazy() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1));
    let idle = 0;
    const t = window.setTimeout(() => {
      idle = ric(() => setReady(true), { timeout: 700 }) as number;
    }, splashRemaining() * 1000);
    return () => {
      window.clearTimeout(t);
      if (idle) (window.cancelIdleCallback ?? window.clearTimeout)(idle);
    };
  }, []);
  return ready ? <OceanMorph /> : null;
}
