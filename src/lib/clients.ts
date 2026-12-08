import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { readClients } from "./clients-store";

export const CLIENTS_TAG = "clients";

export type PublicClient = { id: string; name: string; src: string; url: string; sample?: boolean };

/** Visible clients for the website. Cached; the admin panel refreshes it on every change. */
export async function getPublicClients(): Promise<PublicClient[]> {
  "use cache";
  cacheTag(CLIENTS_TAG);
  cacheLife("days");
  const list = await readClients();
  return list.filter((c) => c.visible).map((c) => ({ id: c.id, name: c.name, src: logoSrc(c.logo), url: c.url, sample: c.sample }));
}

export const logoSrc = (file: string) => (file.startsWith("/") ? file : `/api/client-logo/${file}`);

/** A page on this site ("/services/…") or an http(s) link; "" for empty, null for invalid. */
export function cleanUrl(input: string): string | null {
  const v = input.trim();
  if (!v) return "";
  // same-site path; "//host" and backslashes are refused (they can point off-site)
  if (/^\/(?!\/)[^\s\\<>"']*$/.test(v)) return v.slice(0, 300);
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (!u.hostname.includes(".") && u.hostname !== "localhost") return null;
    return u.toString().slice(0, 500);
  } catch {
    return null;
  }
}
