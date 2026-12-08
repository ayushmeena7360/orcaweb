/**
 * Procedural point-cloud generators. Every 3D visual on the site is built from
 * the same luminous particle "ocean" — only the form changes — so the brand reads
 * as one coherent world. All generators return exactly `n` points so any shape
 * can morph into any other.
 */

export type ShapeName =
  | "sphere"
  | "orca"
  | "knot"
  | "lattice"
  | "blob"
  | "rings"
  | "screens"
  | "vortex"
  | "wave"
  | "helix";

// Deterministic PRNG so server/client and re-renders agree.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

function sphere(n: number, r = 1.6) {
  const out = new Float32Array(n * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const rnd = mulberry32(7);
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = golden * i;
    // a thin shell with a few inner particles gives depth
    const rr = r * (rnd() < 0.86 ? 1 + (rnd() - 0.5) * 0.04 : 0.55 + rnd() * 0.4);
    out.set([Math.cos(th) * rad * rr, y * rr, Math.sin(th) * rad * rr], i * 3);
  }
  return out;
}

/**
 * Orca built from its real proportions: blunt rounded head, girth peaking about 40% back from the
 * nose, a narrow tail stock, tall raked dorsal fin, paddle-shaped pectorals and swept flukes.
 * Also returns a per-particle tone (0 = dark body, 1 = white marking) for the eye patch, chin,
 * belly and flank sweep, plus the grey saddle behind the fin — the markings that make it read as an orca.
 */
const orcaTones = new Map<number, Float32Array>();
const orcaNormals = new Map<number, Float32Array>();
function orca(n: number) {
  const out = new Float32Array(n * 3);
  const tone = new Float32Array(n);
  const normal = new Float32Array(n * 3); // zero = thin part (fins), visible from both sides
  const rnd = mulberry32(11);
  const L = 4.4; // nose at +x, tail at -x
  const R = 0.58;
  const radius = (u: number) => {
    // u: 0 tail stock → 1 nose; rounded head tapering into a short conical snout
    if (u > 0.6) return R * Math.pow(Math.max(0, 1 - Math.pow((u - 0.6) / 0.42, 2.2)), 0.55);
    const t = u / 0.6;
    return R * (0.13 + 0.87 * Math.pow(Math.sin((t * Math.PI) / 2), 1.25));
  };
  const spine = (u: number) => -0.16 * (1 - u) ** 2 + 0.05 * Math.sin(Math.PI * u);
  const inEllipse = (a: number, b: number, ca: number, cb: number, ra: number, rb: number) =>
    ((a - ca) / ra) ** 2 + ((b - cb) / rb) ** 2 < 1;

  let i = 0;
  const push = (x: number, y: number, z: number, t = 0, nx = 0, ny = 0, nz = 0) => {
    if (i >= n) return;
    out.set([x, y, z], i * 3);
    normal.set([nx, ny, nz], i * 3);
    tone[i++] = t;
  };

  // body surface, sampled evenly by circumference
  const bodyN = Math.floor(n * 0.72);
  while (i < bodyN) {
    const u = rnd();
    const r = radius(u);
    if (rnd() * R > r) continue;
    const a = rnd() * TAU;
    const vy = Math.sin(a); // +1 back, -1 belly
    const vz = Math.cos(a); // ±1 flanks
    const rr = r * (0.97 + rnd() * 0.06);
    const side = Math.abs(vz);
    let t = 0;
    if (side > 0.45 && inEllipse(u, vy, 0.845, 0.18, 0.085, 0.21)) t = 1; // eye patch, above and behind the eye
    else if (u > 0.8 && vy < -0.35) t = 1; // white chin and lower jaw
    else if (u > 0.36 && u <= 0.8 && vy < -0.62) t = 1; // belly stripe
    else if (side > 0.35 && inEllipse(u, vy, 0.31, -0.3, 0.1, 0.45)) t = 1; // flank sweep behind the fin
    else if (vy > 0.75 && u > 0.4 && u < 0.5) t = 0.4; // grey saddle
    push((u - 0.5) * L, spine(u) + vy * rr, vz * rr * 0.8, t, 0, vy, vz);
  }

  // dorsal fin: tall triangle raked back, slightly curved leading edge
  const finN = i + Math.floor(n * 0.09);
  while (i < finN) {
    let a = rnd(), b = rnd();
    if (a + b > 1) { a = 1 - a; b = 1 - b; }
    const front = [0.62, 0.62], back = [-0.22, 0.6], apex = [-0.42, 1.78];
    const x = front[0] + a * (back[0] - front[0]) + b * (apex[0] - front[0]);
    const y = front[1] + a * (back[1] - front[1]) + b * (apex[1] - front[1]);
    const h = (y - 0.6) / 1.18;
    push(x + 0.1 * Math.sin(Math.PI * h) * (1 - a), y, (rnd() - 0.5) * 0.07 * (1 - h));
  }

  // tail flukes: horizontal, swept back, notched in the middle
  const flukeN = i + Math.floor(n * 0.1);
  while (i < flukeN) {
    const s = rnd() < 0.5 ? -1 : 1;
    const t = Math.sqrt(rnd());
    const chord = 0.5 * (1 - Math.pow(t, 1.6)) + 0.06;
    const v = rnd();
    push(-L / 2 - 0.05 - t * 0.5 - v * chord + 0.18 * (1 - t), spine(0) + 0.02 + (rnd() - 0.5) * 0.03, s * (0.05 + t * 1.0), v > 0.8 ? 0.25 : 0);
  }

  // pectoral fins: rounded paddles angled down and back
  while (i < n) {
    const s = rnd() < 0.5 ? -1 : 1;
    const t = rnd();
    const w = (rnd() - 0.5) * 0.42 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05));
    push(0.98 - t * 0.42 + w, -0.36 - t * 0.38 + (rnd() - 0.5) * 0.03, s * (0.44 + t * 0.62));
  }

  orcaTones.set(n, tone);
  orcaNormals.set(n, normal);
  return out;
}

/** Approximate outward surface normals (zero for fins), so the far side can fade out. */
export function getNormals(name: ShapeName, n: number) {
  if (name !== "orca") return null;
  getShape("orca", n);
  return orcaNormals.get(n) ?? null;
}

/** Per-particle marking tones for a shape (only the orca has markings). */
export function getTones(name: ShapeName, n: number) {
  if (name !== "orca") return null;
  getShape("orca", n);
  return orcaTones.get(n) ?? null;
}

function knot(n: number, p = 2, q = 3) {
  const out = new Float32Array(n * 3);
  const rnd = mulberry32(3);
  for (let i = 0; i < n; i++) {
    const t = rnd() * TAU;
    const r = 0.9 + 0.42 * Math.cos(q * t);
    const cx = r * Math.cos(p * t);
    const cy = r * Math.sin(p * t);
    const cz = 0.42 * Math.sin(q * t);
    const a = rnd() * TAU;
    const tube = 0.16 + rnd() * 0.05;
    out.set([cx + Math.cos(a) * tube, cy + Math.sin(a) * tube, cz + Math.sin(a + 1) * tube], i * 3);
  }
  return out;
}

/** Engineered grid — a cube lattice of nodes and edges (build / engineering). */
function lattice(n: number) {
  const out = new Float32Array(n * 3);
  const rnd = mulberry32(5);
  const g = 4;
  const s = 2.4;
  for (let i = 0; i < n; i++) {
    // pick a random edge along one axis
    const axis = Math.floor(rnd() * 3);
    const a = (Math.floor(rnd() * g) / (g - 1) - 0.5) * s;
    const b = (Math.floor(rnd() * g) / (g - 1) - 0.5) * s;
    const t = (rnd() - 0.5) * s;
    const p = axis === 0 ? [t, a, b] : axis === 1 ? [a, t, b] : [a, b, t];
    out.set(p, i * 3);
  }
  return out;
}

/** Organic, creative mass — a sphere distorted by layered sines. */
function blob(n: number) {
  const base = sphere(n, 1.35);
  for (let i = 0; i < n; i++) {
    const x = base[i * 3],
      y = base[i * 3 + 1],
      z = base[i * 3 + 2];
    const d = 1 + 0.28 * Math.sin(x * 2.6 + y * 1.3) * Math.cos(z * 2.2) + 0.12 * Math.sin(y * 5.0);
    base.set([x * d, y * d, z * d], i * 3);
  }
  return base;
}

/** Concentric orbits — search, ranking, visibility. */
function rings(n: number) {
  const out = new Float32Array(n * 3);
  const rnd = mulberry32(9);
  const count = 5;
  for (let i = 0; i < n; i++) {
    const k = Math.floor(rnd() * count);
    const r = 0.45 + k * 0.38;
    const a = rnd() * TAU;
    const tilt = (k - 2) * 0.22;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = z * Math.sin(tilt) + (rnd() - 0.5) * 0.03;
    out.set([x, y, z * Math.cos(tilt)], i * 3);
  }
  return out;
}

/** Stacked broadcast panels — screens floating in depth (OTT / TV). */
function screens(n: number) {
  const out = new Float32Array(n * 3);
  const rnd = mulberry32(13);
  const layers = 4;
  for (let i = 0; i < n; i++) {
    const k = Math.floor(rnd() * layers);
    const w = 2.4 - k * 0.25,
      h = w * 0.5625;
    // more points on the frame than the fill
    let x: number, y: number;
    if (rnd() < 0.45) {
      const e = Math.floor(rnd() * 4);
      const t = rnd() - 0.5;
      x = e < 2 ? t * w : (e === 2 ? -0.5 : 0.5) * w;
      y = e < 2 ? (e === 0 ? -0.5 : 0.5) * h : t * h;
    } else {
      x = (rnd() - 0.5) * w;
      y = (rnd() - 0.5) * h;
    }
    out.set([x + k * 0.18, y + k * 0.12, -k * 0.55 + 0.8], i * 3);
  }
  return out;
}

/** Spiral vortex — a pull toward the centre (call to action). */
function vortex(n: number) {
  const out = new Float32Array(n * 3);
  const rnd = mulberry32(17);
  for (let i = 0; i < n; i++) {
    const t = Math.pow(rnd(), 0.7);
    const arm = Math.floor(rnd() * 3);
    const a = t * 9 + (arm * TAU) / 3 + (rnd() - 0.5) * 0.35;
    const r = 0.15 + t * 2.3;
    out.set([Math.cos(a) * r, (rnd() - 0.5) * 0.25 * (1 - t) + (1 - t) * 0.4, Math.sin(a) * r], i * 3);
  }
  return out;
}

/** Undulating ocean surface. */
function wave(n: number) {
  const out = new Float32Array(n * 3);
  const side = Math.ceil(Math.sqrt(n));
  for (let i = 0; i < n; i++) {
    const gx = (i % side) / side - 0.5;
    const gz = Math.floor(i / side) / side - 0.5;
    const x = gx * 9,
      z = gz * 9;
    out.set([x, Math.sin(x * 0.9) * 0.25 + Math.cos(z * 1.1) * 0.25, z], i * 3);
  }
  return out;
}

function helix(n: number) {
  const out = new Float32Array(n * 3);
  const rnd = mulberry32(21);
  for (let i = 0; i < n; i++) {
    const t = rnd();
    const s = rnd() < 0.5 ? 0 : Math.PI;
    const a = t * TAU * 2.2 + s;
    const r = 0.7 + (rnd() - 0.5) * 0.08;
    out.set([Math.cos(a) * r, (t - 0.5) * 4, Math.sin(a) * r], i * 3);
  }
  return out;
}

const generators: Record<ShapeName, (n: number) => Float32Array> = {
  sphere: (n) => sphere(n),
  orca,
  knot: (n) => knot(n),
  lattice,
  blob,
  rings,
  screens,
  vortex,
  wave,
  helix,
};

const cache = new Map<string, Float32Array>();
export function getShape(name: ShapeName, n: number) {
  const key = `${name}:${n}`;
  let s = cache.get(key);
  if (!s) {
    s = generators[name](n);
    cache.set(key, s);
  }
  return s;
}
