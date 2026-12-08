"use server";

import { refresh, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  adminConfigProblem,
  checkPassword,
  clearFailedLogins,
  endSession,
  isAdmin,
  loginBlocked,
  noteFailedLogin,
  startSession,
} from "@/lib/admin-auth";
import { CLIENTS_TAG, cleanUrl } from "@/lib/clients";
import { markAllRead, patchEnquiry, removeEnquiry } from "@/lib/enquiries";
import { deleteLogo, mutateClients, newId, saveLogo } from "@/lib/clients-store";
import { SETTINGS_TAG, saveSettingsGroup } from "@/lib/settings";
import { SECTIONS, type HomeSettings, type SectionSettings, type SettingsGroup } from "@/lib/settings-shared";

export type FormState = { ok?: string; error?: string; at?: number };

const text = (fd: FormData, key: string, max: number) => {
  const v = fd.get(key);
  return typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "";
};

/** Every action re-checks the session: the UI hiding a button is not security. */
async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Unauthorized");
}

const done = (msg: string): FormState => {
  updateTag(CLIENTS_TAG);
  return { ok: msg, at: Date.now() };
};

/* ── session ── */

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  const problem = adminConfigProblem();
  if (problem) return { error: "Admin login is not configured on this server yet. See README → Admin panel." };
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "local").trim();
  if (loginBlocked(ip)) return { error: "Too many wrong attempts. Try again in 15 minutes." };
  if (!checkPassword(typeof fd.get("password") === "string" ? (fd.get("password") as string) : "")) {
    noteFailedLogin(ip);
    await new Promise((r) => setTimeout(r, 600));
    return { error: "Wrong password." };
  }
  clearFailedLogins(ip);
  await startSession();
  redirect("/admin/");
}

export async function logout() {
  await endSession();
  redirect("/admin/");
}

/* ── clients ── */

export async function addClient(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const name = text(fd, "name", 80);
  if (!name) return { error: "Enter the client's name." };
  const url = cleanUrl(text(fd, "url", 500));
  if (url === null) return { error: "The link must be a web address, e.g. https://example.com/work" };
  const saved = await saveLogo(fd.get("logo") as File);
  if (!saved.ok) return { error: saved.error };
  await mutateClients((list) => {
    list.push({ id: newId(), name, logo: saved.name, url, visible: fd.get("visible") === "on", order: list.length, createdAt: new Date().toISOString() });
  });
  return done(`“${name}” added.`);
}

export async function updateClient(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = text(fd, "id", 40);
  const name = text(fd, "name", 80);
  if (!name) return { error: "Enter the client's name." };
  const url = cleanUrl(text(fd, "url", 500));
  if (url === null) return { error: "The link must be a web address, e.g. https://example.com/work" };
  const file = fd.get("logo");
  let logo: string | null = null;
  if (file instanceof File && file.size > 0) {
    const saved = await saveLogo(file);
    if (!saved.ok) return { error: saved.error };
    logo = saved.name;
  }
  const old = await mutateClients((list) => {
    const c = list.find((x) => x.id === id);
    if (!c) return undefined;
    const prevLogo = c.logo;
    Object.assign(c, { name, url, visible: fd.get("visible") === "on" }, logo ? { logo } : {});
    return logo ? prevLogo : "";
  });
  if (old === undefined) {
    if (logo) await deleteLogo(logo);
    return { error: "That client no longer exists." };
  }
  if (old) await deleteLogo(old);
  return done(`“${name}” saved.`);
}

export async function toggleClient(id: string) {
  await requireAdmin();
  await mutateClients((list) => {
    const c = list.find((x) => x.id === id);
    if (c) c.visible = !c.visible;
  });
  updateTag(CLIENTS_TAG);
}

export async function moveClient(id: string, dir: -1 | 1) {
  await requireAdmin();
  await mutateClients((list) => {
    const i = list.findIndex((x) => x.id === id);
    const j = i + (dir === -1 ? -1 : 1);
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i].order, list[j].order] = [list[j].order, list[i].order];
  });
  updateTag(CLIENTS_TAG);
}

export async function deleteClient(id: string) {
  await requireAdmin();
  const logo = await mutateClients((list) => {
    const i = list.findIndex((x) => x.id === id);
    return i < 0 ? null : list.splice(i, 1)[0].logo;
  });
  if (logo) await deleteLogo(logo);
  updateTag(CLIENTS_TAG);
}

export async function removeSampleClients() {
  await requireAdmin();
  await mutateClients((list) => {
    for (let i = list.length - 1; i >= 0; i--) if (list[i].sample) list.splice(i, 1);
  });
  updateTag(CLIENTS_TAG);
}

/* ── website settings ── */

const lines = (fd: FormData, key: string, maxItems: number, maxLen: number) =>
  block(fd, key, 20_000)
    .split(/\r?\n/)
    .map((l) => l.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);

// text() strips newlines from single-line fields; textareas keep their line breaks here
const block = (fd: FormData, key: string, max: number) => {
  const v = fd.get(key);
  return typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").trim().slice(0, max) : "";
};

const savedSettings = (msg: string): FormState => {
  updateTag(SETTINGS_TAG);
  return { ok: msg, at: Date.now() };
};

export async function saveContact(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const emails = block(fd, "emails", 2000).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 5);
  const badEmail = emails.find((e) => !/^[^\s@<>"']{1,64}@[^\s@<>"']+\.[a-z]{2,}$/i.test(e) || e.length > 254);
  if (badEmail) return { error: `“${badEmail}” is not a valid email address.` };
  const phones = block(fd, "phones", 500).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 4);
  const badPhone = phones.find((p) => !/^\+?[\d][\d\s()-]{5,22}$/.test(p));
  if (badPhone) return { error: `“${badPhone}” is not a valid phone number.` };
  const whatsapp = text(fd, "whatsapp", 30).replace(/\D/g, "");
  if (whatsapp && (whatsapp.length < 8 || whatsapp.length > 15)) return { error: "WhatsApp number must include the country code, e.g. 917354477544." };
  const socials: { label: string; href: string }[] = [];
  for (const row of block(fd, "socials", 4000).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 10)) {
    const [label, ...rest] = row.split("|");
    const href = cleanUrl(rest.join("|"));
    if (!label?.trim() || !href || href.startsWith("/")) return { error: `Social link “${row}” should look like: Instagram | https://instagram.com/yourpage` };
    socials.push({ label: label.trim().slice(0, 40), href });
  }
  await saveSettingsGroup("contact", { emails, phones, whatsapp, footerBlurb: block(fd, "footerBlurb", 300), socials });
  return savedSettings("Contact details saved. The whole site is updated.");
}

export async function saveHomeText(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const need = (k: string, label: string, max: number) => {
    const v = block(fd, k, max).replace(/\s*\r?\n\s*/g, " ");
    if (!v) throw new Error(label);
    return v;
  };
  try {
    const home: HomeSettings = {
      heroLine: need("heroLine", "Hero line", 300),
      whoHeading: need("whoHeading", "Who We Are heading", 200),
      whoLead: need("whoLead", "Who We Are intro", 1200),
      whoBody: lines(fd, "whoBody", 6, 1200),
      builtHeading: need("builtHeading", "Built for Brands heading", 160),
      builtBody: need("builtBody", "Built for Brands text", 1200),
      servicesIntro: need("servicesIntro", "Services intro", 300),
      whyHeading: need("whyHeading", "Why Choose Us heading", 300),
      whyPoints: lines(fd, "whyPoints", 9, 120),
      processHeading: need("processHeading", "Process heading", 300),
      valuesIntro: need("valuesIntro", "Values intro", 400),
      blogHeading: need("blogHeading", "Blog heading", 200),
      ctaHeading: need("ctaHeading", "Closing heading", 160),
      ctaBody: need("ctaBody", "Closing text", 400),
    };
    await saveSettingsGroup("home", home);
  } catch (e) {
    return { error: `“${(e as Error).message}” can’t be empty.` };
  }
  return savedSettings("Home page text saved.");
}

export async function saveSections(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const sections = Object.fromEntries(SECTIONS.map((s) => [s.key, fd.get(s.key) === "on"])) as SectionSettings;
  await saveSettingsGroup("sections", sections);
  return savedSettings("Home page sections saved.");
}

export async function resetSettings(group: SettingsGroup) {
  await requireAdmin();
  if (!["contact", "home", "sections", "site"].includes(group)) return;
  await saveSettingsGroup(group, null);
  updateTag(SETTINGS_TAG);
}

export async function saveSiteSettings(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const enquiryEmails = block(fd, "enquiryEmails", 2000).split(/[\r\n,]+/).map((l) => l.trim()).filter(Boolean).slice(0, 5);
  const bad = enquiryEmails.find((e) => !/^[^\s@<>"']{1,64}@[^\s@<>"']+\.[a-z]{2,}$/i.test(e) || e.length > 254);
  if (bad) return { error: `“${bad}” is not a valid email address.` };
  if (!enquiryEmails.length) return { error: "Add at least one email to receive enquiries." };
  await saveSettingsGroup("site", { clientsPage: fd.get("clientsPage") === "on", enquiryEmails });
  return savedSettings("Settings saved.");
}

/* ── enquiries ── */

export async function setEnquiryRead(id: string, read: boolean) {
  await requireAdmin();
  await patchEnquiry(id, { status: read ? "read" : "new" });
  refresh();
}

export async function readAllEnquiries() {
  await requireAdmin();
  await markAllRead();
  refresh();
}

export async function deleteEnquiry(id: string) {
  await requireAdmin();
  await removeEnquiry(id);
  refresh();
}
