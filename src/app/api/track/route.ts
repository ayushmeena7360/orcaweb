import { isBot, recordClick, recordView } from "@/lib/analytics";

/**
 * Receives anonymous page-view / click pings from the site (navigator.sendBeacon).
 * Always answers 204 so it never shows an error in the visitor's browser.
 */
const done = () => new Response(null, { status: 204 });
const hits = new Map<string, { n: number; t: number }>();

export async function POST(req: Request) {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";
  const origin = req.headers.get("origin");
  try {
    if (origin && new URL(origin).host !== host) return done();
  } catch {
    return done();
  }
  const ua = req.headers.get("user-agent") ?? "";
  if (isBot(ua)) return done();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";

  // max 120 pings a minute per address
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v.t > 60_000) hits.delete(k);
  const h = hits.get(ip);
  if (h && now - h.t < 60_000) {
    if (++h.n > 120) return done();
  } else hits.set(ip, { n: 1, t: now });

  let body: { t?: unknown; p?: unknown; r?: unknown; id?: unknown };
  try {
    const raw = await req.text();
    if (raw.length > 2000) return done();
    body = JSON.parse(raw);
  } catch {
    return done();
  }

  if (body.t === "click" && typeof body.id === "string" && /^[\w-]{1,60}$/.test(body.id)) {
    recordClick(`client:${body.id}`);
    return done();
  }
  if (body.t === "view" && typeof body.p === "string") {
    const path = body.p.split(/[?#]/)[0].slice(0, 200);
    if (!path.startsWith("/") || path.startsWith("/admin") || path.startsWith("/api")) return done();
    recordView({ path, ref: typeof body.r === "string" ? body.r.slice(0, 500) : "", ip, ua, host });
  }
  return done();
}
