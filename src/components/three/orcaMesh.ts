/**
 * Geometry of the brand orca: a low-poly triangulated body (staggered rings), fins and
 * flukes, with per-face marking tones (white eye patch, jaw, belly, flank; grey saddle).
 * Pure data, shared by the plexus sculpture and the dot-cloud orca.
 */

export type V3 = [number, number, number];
type Tri = { a: V3; b: V3; c: V3; tone: number; n: V3 | null };

export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;
const L = 4.4; // nose at +x
const R = 0.66;
const radius = (u: number) =>
  u > 0.6
    ? R * Math.pow(Math.max(0, 1 - Math.pow((u - 0.6) / 0.42, 2.2)), 0.55)
    : R * (0.2 + 0.8 * Math.pow(Math.sin(((u / 0.6) * Math.PI) / 2), 1.1));
const spine = (u: number) => -0.16 * (1 - u) ** 2 + 0.05 * Math.sin(Math.PI * u);
const top = (u: number) => spine(u) + radius(u);

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** White markings, from the artwork: eye patch, big jaw/throat patch, belly, flank sweep, grey saddle. */
function marking(u: number, vy: number, side: number) {
  const ell = (cu: number, cv: number, ru: number, rv: number) => ((u - cu) / ru) ** 2 + ((vy - cv) / rv) ** 2 < 1;
  if (side > 0.3 && ell(0.82, 0.36, 0.09, 0.24)) return 1;
  if (u > 0.64 && u < 0.985 && vy < -0.62 + (u - 0.64) * 2.1) return 1;
  if (u > 0.34 && u <= 0.64 && vy < -0.68) return 1;
  if (side > 0.3 && ell(0.3, -0.38, 0.11, 0.42)) return 1;
  if (vy > 0.6 && u > 0.4 && u < 0.52) return 0.5;
  return 0;
}

export type PlexusData = {
  faces: { pos: Float32Array; normal: Float32Array; tone: Float32Array; rand: Float32Array };
  edges: { pos: Float32Array; normal: Float32Array; tone: Float32Array };
  nodes: { pos: Float32Array; normal: Float32Array; rand: Float32Array };
  sparkles: { pos: Float32Array; normal: Float32Array; rand: Float32Array };
};

let cached: PlexusData | null = null;

export function buildPlexusOrca(): PlexusData {
  if (cached) return cached;
  const rnd = mulberry32(23);
  const tris: Tri[] = [];

  // ── body: staggered rings give a natural triangular lattice ──
  const NU = 40;
  const NA = 18;
  const ring: V3[][] = [];
  for (let i = 0; i <= NU; i++) {
    const u = 0.004 + (i / NU) * 0.99;
    const r = radius(u);
    const row: V3[] = [];
    for (let j = 0; j < NA; j++) {
      const a = ((j + (i % 2) * 0.5) / NA) * TAU + (rnd() - 0.5) * 0.14;
      const rr = r * (1 + (rnd() - 0.5) * 0.1);
      row.push([(u - 0.5) * L + (rnd() - 0.5) * 0.06, spine(u) + Math.sin(a) * rr, Math.cos(a) * rr * 0.8]);
    }
    ring.push(row);
  }
  const bodyTri = (a: V3, b: V3, c: V3) => {
    const cen: V3 = mul(add(add(a, b), c), 1 / 3);
    const u = Math.min(0.999, Math.max(0, cen[0] / L + 0.5));
    const radial = norm([0, cen[1] - spine(u), cen[2] / 0.8]);
    let n = norm(cross(sub(b, a), sub(c, a)));
    if (dot(n, radial) < 0) n = mul(n, -1);
    tris.push({ a, b, c, tone: marking(u, radial[1], Math.abs(radial[2])), n });
  };
  for (let i = 0; i < NU; i++) {
    const lo = ring[i];
    const up = ring[i + 1];
    for (let j = 0; j < NA; j++) {
      const j1 = (j + 1) % NA;
      if (i % 2 === 0) {
        bodyTri(lo[j], lo[j1], up[j]);
        bodyTri(up[j], lo[j1], up[j1]);
      } else {
        bodyTri(lo[j], lo[j1], up[j1]);
        bodyTri(up[j], lo[j], up[j1]);
      }
    }
  }
  const tip: V3 = [0.494 * L + 0.07, spine(1) + 0.03, 0];
  const tail: V3 = [-0.496 * L - 0.04, spine(0), 0];
  for (let j = 0; j < NA; j++) {
    const j1 = (j + 1) % NA;
    bodyTri(ring[NU][j], ring[NU][j1], tip);
    bodyTri(ring[0][j1], ring[0][j], tail);
  }

  // ── fins: subdivided flat panels with jittered interior vertices ──
  const panel = (a: V3, b: V3, c: V3, level: number, tone: number) => {
    const P: V3[][] = [];
    for (let i = 0; i <= level; i++) {
      P.push([]);
      for (let j = 0; j <= level - i; j++) {
        let p = add(a, add(mul(sub(b, a), i / level), mul(sub(c, a), j / level)));
        if (i > 0 && j > 0 && i + j < level) p = add(p, [(rnd() - 0.5) * 0.08, (rnd() - 0.5) * 0.08, 0]);
        P[i].push(p);
      }
    }
    for (let i = 0; i < level; i++)
      for (let j = 0; j < level - i; j++) {
        tris.push({ a: P[i][j], b: P[i + 1][j], c: P[i][j + 1], tone, n: null });
        if (i + j < level - 1) tris.push({ a: P[i + 1][j], b: P[i + 1][j + 1], c: P[i][j + 1], tone, n: null });
      }
  };

  // dorsal: tall, raked back, convex leading edge, concave trailing edge
  const F: V3 = [0.53, top(0.62) - 0.06, 0];
  const B: V3 = [-0.22, top(0.45) - 0.06, 0];
  const LE: V3 = [0.1, top(0.55) + 0.62, 0];
  const A: V3 = [-0.52, top(0.5) + 1.18, 0];
  const TE: V3 = [-0.27, top(0.45) + 0.46, 0];
  panel(F, LE, B, 3, 0);
  panel(LE, TE, B, 3, 0);
  panel(LE, A, TE, 2, 0);

  // pectorals: big paddles hanging down and back, one each side
  for (const s of [1, -1]) {
    const root: V3 = [1.0, spine(0.73) - 0.36, s * 0.38];
    const tipP: V3 = [0.42, root[1] - 0.98, s * 0.74];
    const d = sub(tipP, root);
    const w: V3 = [0.17, -0.1, 0];
    const R1 = add(root, mul(w, 0.8));
    const R2 = sub(root, mul(w, 0.8));
    const M1 = add(add(root, mul(d, 0.55)), mul(w, 1.15));
    const M2 = sub(add(root, mul(d, 0.55)), mul(w, 1.15));
    panel(R1, R2, M1, 2, 0.12);
    panel(R2, M2, M1, 2, 0.12);
    panel(M1, M2, tipP, 2, 0.12);
  }

  // flukes: swept lobes, twisted so both read in side view
  const tw = 0.45;
  const twist = (p: V3): V3 => [p[0], p[1] + p[2] * Math.sin(tw), p[2] * Math.cos(tw)];
  const fy = spine(0);
  for (const s of [1, -1]) {
    const Rt: V3 = [-2.15, fy, 0];
    const Le = twist([-2.38, fy - 0.03, s * 0.62]);
    const Tp = twist([-3.05, fy - 0.06, s * 1.08]);
    const Nt = twist([-2.8, fy, s * 0.16]);
    panel(Rt, Le, Tp, 3, 0.08);
    panel(Rt, Tp, Nt, 2, 0.08);
  }

  // ── flatten into GPU buffers ──
  const nT = tris.length;
  const fPos = new Float32Array(nT * 9);
  const fNor = new Float32Array(nT * 9);
  const fTone = new Float32Array(nT * 3);
  const fRand = new Float32Array(nT * 3);
  const edgeMap = new Map<string, { a: V3; b: V3; n: V3; tone: number }>();
  const nodeMap = new Map<string, { p: V3; n: V3 }>();
  const key = (p: V3) => `${p[0].toFixed(4)},${p[1].toFixed(4)},${p[2].toFixed(4)}`;
  const areas: number[] = [];
  tris.forEach((t, k) => {
    const n: V3 = t.n ?? [0, 0, 0];
    const r = rnd();
    [t.a, t.b, t.c].forEach((p, v) => {
      fPos.set(p, k * 9 + v * 3);
      fNor.set(n, k * 9 + v * 3);
      fTone[k * 3 + v] = t.tone;
      fRand[k * 3 + v] = r;
      if (!nodeMap.has(key(p))) nodeMap.set(key(p), { p, n });
    });
    for (const [p, q] of [
      [t.a, t.b],
      [t.b, t.c],
      [t.c, t.a],
    ] as [V3, V3][]) {
      const ek = [key(p), key(q)].sort().join("|");
      if (!edgeMap.has(ek)) edgeMap.set(ek, { a: p, b: q, n, tone: t.tone });
    }
    areas.push(Math.hypot(...cross(sub(t.b, t.a), sub(t.c, t.a))) / 2);
  });

  const edges = [...edgeMap.values()];
  const ePos = new Float32Array(edges.length * 6);
  const eNor = new Float32Array(edges.length * 6);
  const eTone = new Float32Array(edges.length * 2);
  edges.forEach((e, k) => {
    ePos.set([...e.a, ...e.b], k * 6);
    eNor.set([...e.n, ...e.n], k * 6);
    eTone[k * 2] = eTone[k * 2 + 1] = e.tone;
  });

  // nodes: only a share of vertices light up, like the artwork's scattered points
  const nodes = [...nodeMap.values()].filter(() => rnd() < 0.55);
  const nPos = new Float32Array(nodes.length * 3);
  const nNor = new Float32Array(nodes.length * 3);
  const nRand = new Float32Array(nodes.length);
  nodes.forEach((v, k) => {
    nPos.set(v.p, k * 3);
    nNor.set(v.n, k * 3);
    nRand[k] = rnd();
  });

  // sparkles scattered over the skin, weighted by face area
  const SP = 1400;
  const total = areas.reduce((s, a) => s + a, 0);
  const sPos = new Float32Array(SP * 3);
  const sNor = new Float32Array(SP * 3);
  const sRand = new Float32Array(SP);
  for (let k = 0; k < SP; k++) {
    let x = rnd() * total;
    let idx = 0;
    while (idx < areas.length - 1 && x > areas[idx]) x -= areas[idx++];
    const t = tris[idx];
    let a = rnd(),
      b = rnd();
    if (a + b > 1) {
      a = 1 - a;
      b = 1 - b;
    }
    sPos.set(add(t.a, add(mul(sub(t.b, t.a), a), mul(sub(t.c, t.a), b))), k * 3);
    sNor.set(t.n ?? [0, 0, 0], k * 3);
    sRand[k] = rnd();
  }

  cached = {
    faces: { pos: fPos, normal: fNor, tone: fTone, rand: fRand },
    edges: { pos: ePos, normal: eNor, tone: eTone },
    nodes: { pos: nPos, normal: nNor, rand: nRand },
    sparkles: { pos: sPos, normal: sNor, rand: sRand },
  };
  return cached;
}

