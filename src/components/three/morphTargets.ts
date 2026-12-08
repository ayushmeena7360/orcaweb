/**
 * Point-cloud targets for the home page's scroll morph. Every target has exactly `n`
 * points, so the same particles can flow from the orca into each service icon:
 *  - "orca": dots sampled from the brand's orca artwork (dense, bright markings; sparser body)
 *  - "icon:<service-slug>": a glyph drawn once on an offscreen canvas, sampled into dots,
 *    rim pixels marked brighter so the icon reads crisply
 */
import { mulberry32 } from "./orcaMesh";
import { ORCA_IMG, ORCA_IMG_DATA } from "./orcaImageData";

export type Target = {
  pos: Float32Array;
  tone: Float32Array;
  /** per-dot size multiplier (finer dots on outlines); 1 when absent */
  scale?: Float32Array;
  normal: Float32Array;
  /** bounding size and centre in model units, used to fit the target into its anchor */
  w: number;
  h: number;
  cx: number;
  cy: number;
};

const cache = new Map<string, Target>();

export function getTarget(key: string, n: number): Target {
  const k = `${key}:${n}`;
  let t = cache.get(k);
  if (!t) {
    t = key === "orca" ? orcaDots(n) : iconDots(key.replace(/^icon:/, ""), n);
    cache.set(k, t);
  }
  return t;
}

function orcaDots(n: number): Target {
  const { count, bbox } = ORCA_IMG;
  const raw = Uint8Array.from(atob(ORCA_IMG_DATA), (c) => c.charCodeAt(0));
  const xs = new Uint16Array(raw.buffer, 0, count);
  const ys = new Uint16Array(raw.buffer, count * 2, count);
  const ts = raw.subarray(count * 4, count * 5);
  const ss = raw.subarray(count * 5, count * 6);
  const ds = raw.subarray(count * 6, count * 7);
  // the orca (head right, tail left) spans 5.4 model units, centred on the origin
  const [x0, y0, x1, y1] = bbox;
  const k = 5.4 / (x1 - x0);
  const cxp = (x0 + x1) / 2, cyp = (y0 + y1) / 2;
  const rnd = mulberry32(5);
  const pos = new Float32Array(n * 3);
  const tone = new Float32Array(n);
  const scale = new Float32Array(n);
  // points are stored so any prefix is an even subset: phones simply take fewer
  const m = Math.min(n, count);
  for (let i = 0; i < n; i++) {
    const j = i % m;
    pos[i * 3] = ((xs[j] / 30) - cxp) * k;
    pos[i * 3 + 1] = -((ys[j] / 30) - cyp) * k;
    // a rounded body: the outline sits on the mid-plane, the interior bulges both ways,
    // so the silhouette stays crisp as the orca turns
    const d = Math.sqrt(ds[j] / 255);
    pos[i * 3 + 2] = (rnd() < 0.5 ? -1 : 1) * d * (0.18 + rnd() * 0.22);
    tone[i] = ts[j] / 255;
    scale[i] = (ss[j] / 255) * 1.15; // stored 0–1; the orca reads a touch larger than the icons
  }
  return { pos, tone, scale, normal: new Float32Array(n * 3), w: 5.4, h: (y1 - y0) * k, cx: 0, cy: 0 };
}

/* ─────────────────────────── service icons ─────────────────────────── */

/**
 * Real icon artwork on a 24×24 grid: brand marks from Simple Icons (CC0) for Instagram, Meta
 * and Google; the rest are Lucide icons (ISC). Filled marks are filled, Lucide glyphs are
 * stroked at their native 2px weight, then everything is sampled into dots.
 */
type Icon = { mode: "fill" | "stroke"; paths: string[] };
const S = 200; // drawing box (px)

const icons: Record<string, Icon> = {
  "social-media-marketing": { mode: "fill", paths: ["M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"] },
  "meta-advertising-facebook-instagram-ads": { mode: "fill", paths: ["M6.915 4.03c-1.968 0-3.683 1.28-4.871 3.113C.704 9.208 0 11.883 0 14.449c0 .706.07 1.369.21 1.973a6.624 6.624 0 0 0 .265.86 5.297 5.297 0 0 0 .371.761c.696 1.159 1.818 1.927 3.593 1.927 1.497 0 2.633-.671 3.965-2.444.76-1.012 1.144-1.626 2.663-4.32l.756-1.339.186-.325c.061.1.121.196.183.3l2.152 3.595c.724 1.21 1.665 2.556 2.47 3.314 1.046.987 1.992 1.22 3.06 1.22 1.075 0 1.876-.355 2.455-.843a3.743 3.743 0 0 0 .81-.973c.542-.939.861-2.127.861-3.745 0-2.72-.681-5.357-2.084-7.45-1.282-1.912-2.957-2.93-4.716-2.93-1.047 0-2.088.467-3.053 1.308-.652.57-1.257 1.29-1.82 2.05-.69-.875-1.335-1.547-1.958-2.056-1.182-.966-2.315-1.303-3.454-1.303zm10.16 2.053c1.147 0 2.188.758 2.992 1.999 1.132 1.748 1.647 4.195 1.647 6.4 0 1.548-.368 2.9-1.839 2.9-.58 0-1.027-.23-1.664-1.004-.496-.601-1.343-1.878-2.832-4.358l-.617-1.028a44.908 44.908 0 0 0-1.255-1.98c.07-.109.141-.224.211-.327 1.12-1.667 2.118-2.602 3.358-2.602zm-10.201.553c1.265 0 2.058.791 2.675 1.446.307.327.737.871 1.234 1.579l-1.02 1.566c-.757 1.163-1.882 3.017-2.837 4.338-1.191 1.649-1.81 1.817-2.486 1.817-.524 0-1.038-.237-1.383-.794-.263-.426-.464-1.13-.464-2.046 0-2.221.63-4.535 1.66-6.088.454-.687.964-1.226 1.533-1.533a2.264 2.264 0 0 1 1.088-.285z"] },
  "google-advertising-search-display-youtube-ads": { mode: "fill", paths: ["M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"] },
  "website-design-development": { mode: "stroke", paths: ["m18 16 4-4-4-4", "m6 8-4 4 4 4", "m14.5 4-5 16"] },
  "app-development": { mode: "stroke", paths: ["M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-16a2 2 0 0 1 2 -2z", "M12 18h.01"] },
  "search-engine-optimization-seo": { mode: "stroke", paths: ["m8 11 2 2 4-4", "M3 11a8 8 0 1 0 16 0a8 8 0 1 0 -16 0", "m21 21-4.3-4.3"] },
  "graphics-designing": { mode: "stroke", paths: ["m18 13-.654-4.736a4 4 0 0 0-2.756-3.266l-9.163-2.9a2 2 0 0 0-2.017.493l-.82.819a2 2 0 0 0-.492 2.017l2.9 9.163a4 4 0 0 0 3.266 2.756L13 18", "M18.648 12.352a1.205 1.205 0 0 1 1.704 0l1.296 1.296a1.205 1.205 0 0 1 0 1.704l-6.296 6.296a1.205 1.205 0 0 1-1.704 0l-1.296-1.296a1.205 1.205 0 0 1 0-1.704z", "m3 3 6.586 6.586", "M9 11a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"] },
  "branding-visual-identity": { mode: "stroke", paths: ["M10.5 3 8 9l4 13 4-13-2.5-6", "M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z", "M2 9h20"] },
  "influencer-marketing": { mode: "stroke", paths: ["M16.051 12.616a1 1 0 0 1 1.909.024l.737 1.452a1 1 0 0 0 .737.535l1.634.256a1 1 0 0 1 .588 1.806l-1.172 1.168a1 1 0 0 0-.282.866l.259 1.613a1 1 0 0 1-1.541 1.134l-1.465-.75a1 1 0 0 0-.912 0l-1.465.75a1 1 0 0 1-1.539-1.133l.258-1.613a1 1 0 0 0-.282-.866l-1.156-1.153a1 1 0 0 1 .572-1.822l1.633-.256a1 1 0 0 0 .737-.535z", "M8 15H7a4 4 0 0 0-4 4v2", "M6 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"] },
  "content-marketing-strategy": { mode: "stroke", paths: ["M14.364 13.634a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506l4.013-4.009a1 1 0 0 0-3.004-3.004z", "M14.487 7.858A1 1 0 0 1 14 7V2", "M20 19.645V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l2.516 2.516", "M8 18h1"] },
  "lead-generation": { mode: "stroke", paths: ["m12 15 4 4", "M2.352 10.648a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l6.029-6.029a1 1 0 1 1 3 3l-6.029 6.029a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l6.365-6.367A1 1 0 0 0 8.716 4.282z", "m5 8 4 4"] },
  "e-commerce-solutions": { mode: "stroke", paths: ["m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18", "M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25", "M16 20a2 2 0 1 0 4 0a2 2 0 1 0 -4 0", "M6 20a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"] },
  "ott-advertising": { mode: "stroke", paths: ["M15.033 9.44a.647.647 0 0 1 0 1.12l-4.065 2.352a.645.645 0 0 1-.968-.56V7.648a.645.645 0 0 1 .967-.56z", "M7 21h10", "M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2z"] },
  "television-advertising": { mode: "stroke", paths: ["m17 2-5 5-5-5", "M4 7h16a2 2 0 0 1 2 2v11a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2z"] },
  "ai-tools-digital-enhancement": { mode: "stroke", paths: ["M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z", "M20 2v4", "M22 4h-4", "M2 20a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"] },
  // page heroes (Lucide)
  "page-blog": { mode: "stroke", paths: ["M15 18h-5", "M18 14h-8", "M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2", "M11 6h6a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-6a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1z"] },
  "page-contact": { mode: "stroke", paths: ["M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719", "M8 12h.01", "M12 12h.01", "M16 12h.01"] },
  "page-discuss": { mode: "stroke", paths: ["M8 2v3", "M16 2v3", "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2z", "M3 9h18", "m9 15 2 2 4-4"] },
  "page-privacy": { mode: "stroke", paths: ["M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z", "m9 12 2 2 4-4"] },
};

/** Every service slug that has an icon (for idle-time prewarming). */
export const iconKeys = Object.keys(icons);

function iconDots(slug: string, n: number): Target {
  const icon = icons[slug] ?? icons["website-design-development"];
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d", { willReadFrequently: true })!;
  c.fillStyle = c.strokeStyle = "#fff";
  c.lineCap = "round";
  c.lineJoin = "round";
  // 24-unit grid → 200px box with a small margin
  const u = (S * 0.9) / 24;
  c.setTransform(u, 0, 0, u, S * 0.05, S * 0.05);
  c.lineWidth = 2.1;
  for (const d of icon.paths) {
    const p = new Path2D(d);
    if (icon.mode === "fill") c.fill(p, "evenodd");
    else c.stroke(p);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  const data = c.getImageData(0, 0, S, S).data;
  const filled: number[] = [];
  const edge = new Uint8Array(S * S);
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S && data[(y * S + x) * 4 + 3] > 110;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++)
      if (on(x, y)) {
        filled.push(y * S + x);
        if (!on(x - 2, y) || !on(x + 2, y) || !on(x, y - 2) || !on(x, y + 2)) edge[y * S + x] = 1;
      }
  const rnd = mulberry32(slug.length * 131 + slug.charCodeAt(0));
  const pos = new Float32Array(n * 3);
  const tone = new Float32Array(n);
  const k = 3.2 / S; // icon spans 3.2 model units
  for (let i = 0; i < n; i++) {
    const idx = filled.length ? filled[Math.floor(rnd() * filled.length)] : 0;
    const px = (idx % S) + rnd();
    const py = Math.floor(idx / S) + rnd();
    pos.set([(px - S / 2) * k, -(py - S / 2) * k, (rnd() - 0.5) * 0.3], i * 3);
    tone[i] = edge[idx] ? 0.55 : 0;
  }
  return { pos, tone, normal: new Float32Array(n * 3), w: 3.2, h: 3.2, cx: 0, cy: 0 };
}
