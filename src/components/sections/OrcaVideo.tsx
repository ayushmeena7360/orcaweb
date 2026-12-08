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

export function OrcaVideo() {
  // null on the server; on the client the portal mounts and picks the clip for the screen size
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const mobile = useSyncExternalStore(subscribe, () => window.matchMedia(MQ).matches, () => false);
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!mounted) return;
    const el = box.current;
    const v = vid.current;
    if (!el || !v) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let playing = false;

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
    return () => cancelAnimationFrame(raf);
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
    </div>,
    document.body,
  );
}
