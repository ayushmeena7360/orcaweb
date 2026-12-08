import { NextResponse } from "next/server";
import { str, validateContact, type ContactPayload } from "@/lib/contact-schema";
import { addEnquiry, patchEnquiry, type DeliveryStatus } from "@/lib/enquiries";
import { readSettingsFresh } from "@/lib/settings";

/**
 * Contact form endpoint. Every enquiry is saved (visible in /admin → Enquiries) and then
 * emailed to the inboxes chosen in /admin → Settings. Email is configured with environment
 * variables (see README → "Contact form"); no secrets live in the code:
 *   RESEND_API_KEY      – API key from resend.com (email delivery)
 *   CONTACT_TO_EMAIL    – fallback inbox(es) if none are set in the admin panel
 *   CONTACT_FROM_EMAIL  – verified sender, e.g. "ORCAWEB Website <web@orcawebdigital.com>"
 *   CONTACT_WEBHOOK_URL – optional: also POST the enquiry as JSON (CRM, Sheets, Zapier…)
 */

// Best-effort, per-instance rate limit (5 messages / 10 min / IP). Old entries are pruned so
// the map can't grow without bound. For multi-instance hosting put a shared limiter in front.
const WINDOW = 10 * 60_000;
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > WINDOW) hits.delete(k);
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

/** Same-site check: browsers always send Origin on POST; reject posts from other sites. */
function foreignOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return true;
  }
}

/** Strip control characters / line breaks from single-line fields (subject-line safety). */
const oneLine = (s: string) => s.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function POST(req: Request) {
  if (foreignOrigin(req)) return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 403 });
  if (!(req.headers.get("content-type") ?? "").includes("application/json"))
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 415 });

  let body: Partial<ContactPayload>;
  try {
    const raw = await req.text();
    if (raw.length > 16_000) return NextResponse.json({ ok: false, error: "Message too large." }, { status: 413 });
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("shape");
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  // bots fill hidden fields — pretend success, send nothing
  if (str(body.company)) return NextResponse.json({ ok: true });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) return NextResponse.json({ ok: false, error: "Too many messages — please try again in a few minutes." }, { status: 429 });

  const errors = validateContact(body);
  if (Object.keys(errors).length) return NextResponse.json({ ok: false, errors }, { status: 422 });

  const data = {
    name: oneLine(str(body.name)),
    email: oneLine(str(body.email)),
    phone: oneLine(str(body.phone)),
    message: str(body.message).trim(),
    services: Array.isArray(body.services)
      ? body.services.filter((s): s is string => typeof s === "string").map((s) => oneLine(s).slice(0, 120)).slice(0, 20)
      : [],
    source: body.source === "lets-discuss" ? "Let’s Discuss" : "Contact Us",
    at: new Date().toISOString(),
  };

  // 1) keep it: every enquiry is saved and shown in /admin → Enquiries
  const saved = await addEnquiry(data).catch((err) => {
    console.error("[contact] could not save enquiry:", err instanceof Error ? err.message : err);
    return null;
  });

  // 2) send it: to the inboxes set in /admin → Settings (falls back to CONTACT_TO_EMAIL)
  const { RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL, CONTACT_WEBHOOK_URL } = process.env;
  const { settings } = await readSettingsFresh();
  const to = settings.site.enquiryEmails.length ? settings.site.enquiryEmails : (CONTACT_TO_EMAIL ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const emailConfigured = !!(RESEND_API_KEY && CONTACT_FROM_EMAIL && to.length);

  let emailStatus: DeliveryStatus = "off";
  let webhookOk = true;
  if (emailConfigured) {
    const rows = [
      ["Name", data.name],
      ["Phone", data.phone],
      ["Email", data.email || "—"],
      ["Services", data.services.join(", ") || "—"],
      ["Message", data.message || "—"],
      ["Form", data.source],
    ];
    emailStatus = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from: CONTACT_FROM_EMAIL,
        to,
        reply_to: data.email || undefined,
        subject: `New enquiry from ${data.name} (${data.source})`,
        html: `<h2>New website enquiry</h2><table cellpadding="6">${rows
          .map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`)
          .join("")}</table>`,
      }),
    })
      .then((r) => (r.ok ? "sent" : (console.error("[contact] email failed:", r.status), "failed")) as DeliveryStatus)
      .catch((err) => (console.error("[contact] email failed:", err instanceof Error ? err.message : err), "failed" as DeliveryStatus));
  }
  if (CONTACT_WEBHOOK_URL) {
    webhookOk = await fetch(CONTACT_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(10_000),
    })
      .then((r) => r.ok)
      .catch(() => false);
  }
  if (saved && emailStatus !== "off") await patchEnquiry(saved.id, { email_status: emailStatus }).catch(() => {});

  // success if the enquiry reached at least one place
  if (saved || emailStatus === "sent" || (CONTACT_WEBHOOK_URL && webhookOk)) return NextResponse.json({ ok: true });
  return NextResponse.json(
    { ok: false, error: `We couldn’t send your message. Please email ${settings.contact.emails[0] ?? "hello@orcawebdigital.com"} or call ${settings.contact.phones[0] ?? "+91 73544 77544"}.` },
    { status: 502 },
  );
}
