import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { readJson, updateJson } from "./data-dir";

/**
 * Privacy-friendly website analytics, stored in <DATA_DIR>/analytics.json.
 * No cookies, no IP addresses, nothing personal is stored: a visitor is recognised for one day
 * by a hash of (random daily key + IP + browser), and that hash only lives in memory.
 * Counts are kept per day (India time) and buffered, then written at most every 15 s.
 */
type Counter = Record<string, number>;
export type Day = { views: number; visitors: number; pages: Counter; refs: Counter; devices: Counter; clicks: Counter };
type Store = { days: Record<string, Day> };

const FILE = "analytics.json";
const KEEP_DAYS = 400;
const MAX_KEYS = 300; // per counter per day, so junk paths can't bloat the file

export const dayKey = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const emptyDay = (): Day => ({ views: 0, visitors: 0, pages: {}, refs: {}, devices: {}, clicks: {} });

// ── in-memory buffer ──
let pending: Record<string, Day> = {};
let timer: ReturnType<typeof setTimeout> | null = null;
let salt = { day: "", key: "" };
const seen = new Set<string>();

function bump(c: Counter, k: string, n = 1) {
  if (k in c || Object.keys(c).length < MAX_KEYS) c[k] = (c[k] ?? 0) + n;
  else c["(other)"] = (c["(other)"] ?? 0) + n;
}

function flushSoon() {
  if (timer) return;
  timer = setTimeout(flush, 15_000);
}

export async function flush() {
  if (timer) clearTimeout(timer);
  timer = null;
  const batch = pending;
  pending = {};
  if (!Object.keys(batch).length) return;
  await updateJson<Store, void>(FILE, () => ({ days: {} }), (store) => {
    store.days ??= {};
    for (const [day, add] of Object.entries(batch)) {
      const d = (store.days[day] ??= emptyDay());
      d.views += add.views;
      d.visitors += add.visitors;
      for (const k of ["pages", "refs", "devices", "clicks"] as const) for (const [key, n] of Object.entries(add[k])) bump((d[k] ??= {}), key, n);
    }
    const keys = Object.keys(store.days).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - KEEP_DAYS))) delete store.days[k];
  }).catch((err) => console.error("[analytics] write failed:", err instanceof Error ? err.message : err));
}

const device = (ua: string) => (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ? "Tablet" : /Mobi|iPhone|Android/i.test(ua) ? "Mobile" : "Desktop");
export const isBot = (ua: string) => !ua || /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios|node-fetch/i.test(ua);

export function recordView(input: { path: string; ref: string; ip: string; ua: string; host: string }) {
  const day = dayKey();
  if (salt.day !== day) {
    salt = { day, key: randomBytes(16).toString("hex") };
    seen.clear();
  }
  const d = (pending[day] ??= emptyDay());
  d.views++;
  const visitor = createHash("sha256").update(`${salt.key}|${input.ip}|${input.ua}`).digest("base64url").slice(0, 16);
  if (!seen.has(visitor)) {
    seen.add(visitor);
    d.visitors++;
    bump(d.devices, device(input.ua));
  }
  bump(d.pages, input.path);
  if (input.ref === "internal") return flushSoon(); // moving between pages isn't a new source
  let ref = "Direct";
  try {
    const h = input.ref ? new URL(input.ref).hostname.replace(/^www\./, "") : "";
    if (h && h !== input.host.replace(/:\d+$/, "").replace(/^www\./, "")) ref = h;
  } catch {}
  bump(d.refs, ref);
  flushSoon();
}

export function recordClick(target: string) {
  const d = (pending[dayKey()] ??= emptyDay());
  bump(d.clicks, target);
  flushSoon();
}

/** Stored days plus anything still waiting in the buffer. */
export async function readAnalytics(): Promise<Record<string, Day>> {
  await flush();
  return (await readJson<Store>(FILE))?.days ?? {};
}
