"use client";

import { useActionState, useEffect, useState, useTransition, type ReactNode } from "react";
import type { Enquiry } from "@/lib/enquiries";
import { SECTIONS, type ContactSettings, type HomeSettings, type SectionSettings, type SettingsGroup, type SiteSettings } from "@/lib/settings-shared";
import {
  deleteEnquiry,
  readAllEnquiries,
  removeSampleClients,
  resetSettings,
  saveContact,
  saveHomeText,
  saveSections,
  saveSiteSettings,
  setEnquiryRead,
  type FormState,
} from "./actions";

const input =
  "mt-2 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm normal-case tracking-normal text-white outline-none transition-colors placeholder:text-haze focus:border-biolume/60";
const label = "block text-xs font-medium uppercase tracking-[0.14em] text-mist";
const hint = "mt-1.5 block text-xs normal-case tracking-normal text-haze";
const btn =
  "inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sea to-tide px-6 py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-50";
const card = "rounded-2xl border border-white/10 bg-white/[0.02] p-6 md:p-8";

/* ── tabs (remembered in the URL hash, so a reload stays on the same tab) ── */

export function AdminTabs({ tabs }: { tabs: { id: string; label: string; content: ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0].id);
  useEffect(() => {
    const fromHash = () => {
      const h = location.hash.slice(1);
      if (tabs.some((t) => t.id === h)) setActive(h);
    };
    fromHash();
    addEventListener("hashchange", fromHash);
    return () => removeEventListener("hashchange", fromHash);
  }, [tabs]);

  return (
    <>
      <div role="tablist" aria-label="Admin sections" className="mt-8 flex gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/[0.03] p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={active === t.id}
            onClick={() => {
              setActive(t.id);
              history.replaceState(null, "", `#${t.id}`);
            }}
            className={`shrink-0 rounded-full px-5 py-2.5 text-sm transition-colors ${active === t.id ? "bg-white/10 font-semibold text-white" : "text-mist hover:text-white"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" hidden={active !== t.id} className="mt-10">
          {t.content}
        </div>
      ))}
    </>
  );
}

/* ── shared bits ── */

function Notice({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="text-sm text-red-300">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm text-emerald-300">{state.ok}</p>;
  return null;
}

function SaveBar({ pending, state, group, customized }: { pending: boolean; state: FormState; group: SettingsGroup; customized: boolean }) {
  const [resetting, start] = useTransition();
  return (
    <div className="sticky bottom-4 z-10 mt-8 flex flex-wrap items-center gap-5 rounded-2xl border border-white/10 bg-[#04131f]/95 px-5 py-4 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.8)] backdrop-blur">
      <button disabled={pending} className={btn}>
        {pending ? "Saving…" : "Save changes"}
      </button>
      <Notice state={state} />
      {customized && (
        <button
          type="button"
          disabled={resetting}
          onClick={() => {
            if (confirm("Put this tab back to the original website text? Your edits here will be lost.")) start(() => resetSettings(group));
          }}
          className="ml-auto text-xs text-mist underline-offset-4 hover:text-white hover:underline disabled:opacity-50"
        >
          {resetting ? "Resetting…" : "Reset to original"}
        </button>
      )}
    </div>
  );
}

function Field({ name, title, help, value, rows, required = true }: { name: string; title: string; help?: string; value: string; rows?: number; required?: boolean }) {
  return (
    <label className={label}>
      {title}
      {rows ? (
        <textarea name={name} defaultValue={value} rows={rows} required={required} className={`${input} resize-y leading-relaxed`} />
      ) : (
        <input name={name} defaultValue={value} required={required} className={input} />
      )}
      {help && <span className={hint}>{help}</span>}
    </label>
  );
}

/* ── contact & social ── */

export function ContactForm({ value, customized }: { value: ContactSettings; customized: boolean }) {
  const [state, action, pending] = useActionState(saveContact, {});
  return (
    <form action={action} key={customized ? "c" : "d"}>
      <p className="mb-6 max-w-2xl text-sm text-mist">Used in the menu, footer, contact pages, service pages, the WhatsApp button and Google’s business info.</p>
      <div className={`${card} grid gap-6 md:grid-cols-2`}>
        <Field name="emails" title="Email addresses" help="One per line. The first one is the main address." value={value.emails.join("\n")} rows={3} required={false} />
        <Field name="phones" title="Phone numbers" help="One per line, e.g. +91 73544 77544" value={value.phones.join("\n")} rows={3} required={false} />
        <Field
          name="whatsapp"
          title="WhatsApp number"
          help="With country code, digits only (e.g. 917354477544). Leave empty to hide the WhatsApp button."
          value={value.whatsapp}
          required={false}
        />
        <Field name="footerBlurb" title="Footer text" value={value.footerBlurb} rows={3} required={false} />
        <div className="md:col-span-2">
          <Field
            name="socials"
            title="Social links"
            help="One per line as: Name | link   (e.g. Instagram | https://www.instagram.com/orcaweb_digital/)"
            value={value.socials.map((s) => `${s.label} | ${s.href}`).join("\n")}
            rows={5}
            required={false}
          />
        </div>
      </div>
      <SaveBar pending={pending} state={state} group="contact" customized={customized} />
    </form>
  );
}

/* ── home page text ── */

export function HomeTextForm({ value, customized }: { value: HomeSettings; customized: boolean }) {
  const [state, action, pending] = useActionState(saveHomeText, {});
  const group = (title: string, children: ReactNode) => (
    <fieldset className={`${card} grid gap-6`}>
      <legend className="px-2 font-[family-name:var(--font-display)] text-base font-semibold text-white">{title}</legend>
      {children}
    </fieldset>
  );
  return (
    <form action={action} key={customized ? "c" : "d"} className="space-y-6">
      {group("Top of the page", <Field name="heroLine" title="Line under ORCAWEB DIGITAL" value={value.heroLine} rows={2} />)}
      {group(
        "Who We Are",
        <>
          <Field name="whoHeading" title="Heading" value={value.whoHeading} rows={2} />
          <Field name="whoLead" title="Intro (large text)" value={value.whoLead} rows={4} />
          <Field name="whoBody" title="Paragraphs" help="Each line is a separate paragraph." value={value.whoBody.join("\n")} rows={5} required={false} />
          <Field name="builtHeading" title="“Built for Brands” card heading" value={value.builtHeading} />
          <Field name="builtBody" title="“Built for Brands” card text" value={value.builtBody} rows={4} />
        </>,
      )}
      {group("Our Services", <Field name="servicesIntro" title="Heading" value={value.servicesIntro} rows={2} />)}
      {group(
        "Why Choose Us",
        <>
          <Field name="whyHeading" title="Heading" value={value.whyHeading} rows={2} />
          <Field name="whyPoints" title="Points" help="One point per line (best with 6)." value={value.whyPoints.join("\n")} rows={6} required={false} />
        </>,
      )}
      {group(
        "Process, Values & Blog",
        <>
          <Field name="processHeading" title="Process heading" value={value.processHeading} rows={2} />
          <Field name="valuesIntro" title="Values intro" value={value.valuesIntro} rows={2} />
          <Field name="blogHeading" title="Blog heading" value={value.blogHeading} rows={2} />
        </>,
      )}
      {group(
        "Closing section",
        <>
          <Field name="ctaHeading" title="Heading" value={value.ctaHeading} />
          <Field name="ctaBody" title="Text" value={value.ctaBody} rows={2} />
        </>,
      )}
      <SaveBar pending={pending} state={state} group="home" customized={customized} />
    </form>
  );
}

/* ── sections on/off ── */

export function SectionsForm({ value, customized }: { value: SectionSettings; customized: boolean }) {
  const [state, action, pending] = useActionState(saveSections, {});
  return (
    <form action={action} key={customized ? "c" : "d"}>
      <p className="mb-6 max-w-2xl text-sm text-mist">Choose which sections appear on the home page. The hero and the closing “Let’s build together” section always show. Section numbers adjust automatically.</p>
      <ul className={`${card} grid gap-3 sm:grid-cols-2`}>
        {SECTIONS.map((s) => (
          <li key={s.key}>
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/10 px-4 py-3.5 transition-colors has-[:checked]:border-biolume/40 has-[:checked]:bg-sea/[0.06]">
              <span className="text-sm text-white">{s.label}</span>
              <input type="checkbox" name={s.key} defaultChecked={value[s.key]} className="peer sr-only" />
              <span aria-hidden className="relative h-6 w-11 rounded-full bg-white/15 transition-colors after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-sea peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-biolume" />
            </label>
          </li>
        ))}
      </ul>
      <SaveBar pending={pending} state={state} group="sections" customized={customized} />
    </form>
  );
}

/* ── sample clients banner ── */

export function SampleNotice({ count }: { count: number }) {
  const [busy, start] = useTransition();
  if (!count) return null;
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300/30 bg-amber-300/[0.06] px-5 py-4 text-sm text-amber-100">
      <p>
        <strong>{count} sample clients</strong> are showing on the website so you can preview the section. Replace them with your real clients.
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          if (confirm(`Remove all ${count} sample clients from the website?`)) start(() => removeSampleClients());
        }}
        className="rounded-full border border-amber-200/40 px-4 py-2 text-xs font-semibold hover:bg-amber-200/10 disabled:opacity-50"
      >
        {busy ? "Removing…" : "Remove all samples"}
      </button>
    </div>
  );
}

/* ── settings: pages & form delivery ── */

export function SiteSettingsForm({ value, customized, emailReady }: { value: SiteSettings; customized: boolean; emailReady: boolean }) {
  const [state, action, pending] = useActionState(saveSiteSettings, {});
  return (
    <form action={action} key={customized ? "c" : "d"} className="space-y-6">
      <div className={card}>
        <h3 className="font-[family-name:var(--font-display)] text-base font-semibold text-white">Our Clients page</h3>
        <label className="mt-4 flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/10 px-4 py-3.5 has-[:checked]:border-biolume/40 has-[:checked]:bg-sea/[0.06]">
          <span className="text-sm text-white">
            Show the separate page at <span className="font-mono text-biolume">/our-clients/</span>
            <span className="mt-1 block text-xs text-haze">When off, the page, its menu link and the “View all clients” button are hidden. The home page section is controlled in Home Sections.</span>
          </span>
          <input type="checkbox" name="clientsPage" defaultChecked={value.clientsPage} className="peer sr-only" />
          <span aria-hidden className="relative h-6 w-11 shrink-0 rounded-full bg-white/15 transition-colors after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-sea peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-biolume" />
        </label>
      </div>

      <div className={card}>
        <h3 className="font-[family-name:var(--font-display)] text-base font-semibold text-white">Contact form enquiries</h3>
        <p className="mt-2 text-sm text-mist">Every message from the Contact Us and Let’s Discuss forms is saved in the Enquiries tab and emailed to these addresses.</p>
        <div className="mt-5">
          <Field name="enquiryEmails" title="Send enquiries to" help="One email per line (max 5)." value={value.enquiryEmails.join("\n")} rows={3} />
        </div>
        <p className={`mt-5 rounded-xl px-4 py-3 text-xs leading-relaxed ${emailReady ? "bg-emerald-400/10 text-emerald-200" : "bg-amber-300/10 text-amber-100"}`}>
          {emailReady
            ? "Email sending is set up on this server."
            : "Email sending is not set up on this server yet, so enquiries are only saved here for now. To also receive them by email, add RESEND_API_KEY and CONTACT_FROM_EMAIL to the server environment (README → Contact form)."}
        </p>
      </div>
      <SaveBar pending={pending} state={state} group="site" customized={customized} />
    </form>
  );
}

/* ── enquiries inbox ── */

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export function EnquiriesPanel({ list }: { list: Enquiry[] }) {
  const [busy, start] = useTransition();
  const [filter, setFilter] = useState<"all" | "new">("all");
  const [open, setOpen] = useState<string | null>(null);
  const unread = list.filter((e) => e.status === "new").length;
  const shown = filter === "new" ? list.filter((e) => e.status === "new") : list;
  const small = "rounded-full border border-white/12 px-3 py-1.5 text-xs text-mist transition-colors hover:border-biolume/50 hover:text-white disabled:opacity-40";

  return (
    <div className={busy ? "opacity-70 transition-opacity" : "transition-opacity"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full border border-white/10 p-1 text-sm">
          {(["all", "new"] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} className={`rounded-full px-4 py-1.5 ${filter === f ? "bg-white/10 font-semibold text-white" : "text-mist"}`}>
              {f === "all" ? `All (${list.length})` : `New (${unread})`}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={!unread || busy} onClick={() => start(() => readAllEnquiries())} className={small}>
            Mark all read
          </button>
          <a href="/api/admin/enquiries/" className={small} download>
            Download CSV
          </a>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-white/15 p-10 text-center text-mist">
          {list.length ? "No new enquiries." : "No enquiries yet. Messages from the website forms will appear here."}
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {shown.map((e) => {
            const isOpen = open === e.id;
            const wa = e.phone.replace(/\D/g, "");
            return (
              <li key={e.id} className={`rounded-2xl border bg-white/[0.02] ${e.status === "new" ? "border-biolume/30" : "border-white/10"}`}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    setOpen(isOpen ? null : e.id);
                    if (!isOpen && e.status === "new") start(() => setEnquiryRead(e.id, true));
                  }}
                  className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 text-left"
                >
                  {e.status === "new" && <span className="h-2 w-2 rounded-full bg-biolume" aria-label="New" />}
                  <span className="font-semibold text-white">{e.name}</span>
                  <span className="text-sm text-mist">{e.phone}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-haze">{e.services.join(", ") || e.message.slice(0, 80)}</span>
                  <span className="text-xs text-haze">{when(e.at)}</span>
                </button>
                {isOpen && (
                  <div className="border-t border-white/10 px-5 py-5 text-sm">
                    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[8rem_1fr]">
                      <dt className="text-mist">Phone</dt>
                      <dd className="flex flex-wrap gap-3 text-white">
                        {e.phone}
                        <a href={`tel:${e.phone.replace(/[^\d+]/g, "")}`} className="text-biolume hover:underline">Call</a>
                        {wa && (
                          <a href={`https://wa.me/${wa.length === 10 ? `91${wa}` : wa}`} target="_blank" rel="noopener noreferrer" className="text-biolume hover:underline">
                            WhatsApp
                          </a>
                        )}
                      </dd>
                      <dt className="text-mist">Email</dt>
                      <dd className="text-white">{e.email ? <a href={`mailto:${e.email}`} className="text-biolume hover:underline">{e.email}</a> : "—"}</dd>
                      <dt className="text-mist">Services</dt>
                      <dd className="text-white">{e.services.join(", ") || "—"}</dd>
                      <dt className="text-mist">Message</dt>
                      <dd className="whitespace-pre-wrap text-white">{e.message || "—"}</dd>
                      <dt className="text-mist">Form</dt>
                      <dd className="text-white">{e.source}</dd>
                      <dt className="text-mist">Email copy</dt>
                      <dd className={e.email_status === "sent" ? "text-emerald-300" : e.email_status === "failed" ? "text-red-300" : "text-haze"}>
                        {e.email_status === "sent" ? "Sent to your inbox" : e.email_status === "failed" ? "Email failed (saved here)" : "Email not set up (saved here)"}
                      </dd>
                    </dl>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button type="button" disabled={busy} onClick={() => start(() => setEnquiryRead(e.id, e.status !== "read"))} className={small}>
                        Mark as {e.status === "read" ? "new" : "read"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          if (confirm(`Delete the enquiry from ${e.name}? This cannot be undone.`)) start(() => deleteEnquiry(e.id));
                        }}
                        className={`${small} hover:!border-red-400/60 hover:!text-red-300`}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
