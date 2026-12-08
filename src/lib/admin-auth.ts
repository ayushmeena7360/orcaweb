import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Single-owner admin login. The password and signing secret live only in the server
 * environment (ADMIN_PASSWORD, ADMIN_SESSION_SECRET; see README → "Admin panel").
 * Session = httpOnly cookie holding "<expiry>.<HMAC(expiry)>": nothing secret in the browser,
 * and changing either env value signs everyone out.
 */
export const SESSION_COOKIE = "orca_admin";
const SESSION_HOURS = 8;

const secret = () => process.env.ADMIN_SESSION_SECRET ?? "";
const password = () => process.env.ADMIN_PASSWORD ?? "";

/** null when ready; otherwise what is missing (shown on the login page, never the values). */
export function adminConfigProblem(): string | null {
  if (password().length < 10) return "ADMIN_PASSWORD is not set (min 10 characters).";
  if (secret().length < 32) return "ADMIN_SESSION_SECRET is not set (min 32 characters).";
  return null;
}

const sign = (payload: string) => createHmac("sha256", `${secret()}|${password()}`).update(payload).digest("base64url");

const sameText = (a: string, b: string) => {
  // hash first so lengths match and timing reveals nothing
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
};

export function checkPassword(input: string) {
  return !adminConfigProblem() && sameText(input, password());
}

export async function startSession() {
  const exp = Date.now() + SESSION_HOURS * 3600_000;
  const value = `${exp}.${sign(String(exp))}`;
  (await cookies()).set(SESSION_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  if (adminConfigProblem()) return false;
  const raw = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  const [exp, mac] = raw.split(".");
  if (!exp || !mac || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return sameText(mac, sign(exp));
}

/* ── login throttling: 5 wrong tries per 15 minutes per IP ── */
const tries = new Map<string, { n: number; until: number }>();
const WINDOW = 15 * 60_000;

export function loginBlocked(ip: string) {
  const t = tries.get(ip);
  return !!t && t.n >= 5 && t.until > Date.now();
}
export function noteFailedLogin(ip: string) {
  const now = Date.now();
  if (tries.size > 5000) for (const [k, v] of tries) if (v.until < now) tries.delete(k);
  const t = tries.get(ip);
  tries.set(ip, t && t.until > now ? { n: t.n + 1, until: t.until } : { n: 1, until: now + WINDOW });
}
export function clearFailedLogins(ip: string) {
  tries.delete(ip);
}
