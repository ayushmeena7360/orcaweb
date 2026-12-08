"use client";

/** One shared, passive window listener for every scene: normalized -1..1 coords. */
export const pointer = { x: 0, y: 0, active: false };

let bound = false;
export function bindPointer() {
  if (bound || typeof window === "undefined") return;
  bound = true;
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      pointer.active = e.pointerType === "mouse";
    },
    { passive: true },
  );
}
