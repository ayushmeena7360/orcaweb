import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { adminConfigProblem, isAdmin } from "@/lib/admin-auth";
import { logoSrc } from "@/lib/clients";
import { readClients } from "@/lib/clients-store";
import { readSettingsFresh } from "@/lib/settings";
import Link from "next/link";
import { logout } from "./actions";
import { AddClientForm, ClientRow, LoginForm } from "./AdminUI";
import { AdminTabs, ContactForm, EnquiriesPanel, HomeTextForm, SampleNotice, SectionsForm, SiteSettingsForm } from "./SettingsUI";
import { Dashboard } from "./Dashboard";
import { buildDashboard } from "./dashboard-data";
import { readEnquiries } from "@/lib/enquiries";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function AdminPage() {
  return (
    <div data-admin-shell className="container-x min-h-svh max-w-5xl py-16 md:py-24">
      <Suspense fallback={<p className="text-mist">Loading…</p>}>
        <Gate />
      </Suspense>
    </div>
  );
}

async function Gate() {
  // always per request: the login state (and whether admin is configured) must never be baked in at build time
  await connection();
  if (!(await isAdmin())) return <LoginForm configProblem={adminConfigProblem()} />;
  const [clients, { settings, customized }, enquiries] = await Promise.all([readClients(), readSettingsFresh(), readEnquiries()]);
  const dashboard = await buildDashboard(enquiries, clients);
  const unread = dashboard.enquiries.unread;
  const emailReady = !!(process.env.RESEND_API_KEY && process.env.CONTACT_FROM_EMAIL);
  const samples = clients.filter((c) => c.sample).length;

  const clientsPanel = (
    <>
      <SampleNotice count={samples} />
      <section aria-labelledby="add-heading">
        <h2 id="add-heading" className="font-[family-name:var(--font-display)] text-xl font-semibold text-white">
          Add a client
        </h2>
        <AddClientForm />
      </section>

      <section className="mt-14" aria-labelledby="list-heading">
        <div className="flex items-baseline justify-between">
          <h2 id="list-heading" className="font-[family-name:var(--font-display)] text-xl font-semibold text-white">
            Clients <span className="text-mist">({clients.length})</span>
          </h2>
          <p className="text-xs text-haze">Order here = order on the site</p>
        </div>
        {clients.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed border-white/15 p-10 text-center text-mist">No clients yet. The section stays hidden on the website until you add one.</p>
        ) : (
          <ul className="mt-6 space-y-3">
            {clients.map((c, i) => (
              <ClientRow key={c.id} client={{ ...c, src: logoSrc(c.logo) }} first={i === 0} last={i === clients.length - 1} />
            ))}
          </ul>
        )}
      </section>
    </>
  );

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-8">
        <div>
          <p className="text-eyebrow text-biolume">ORCAWEB Admin</p>
          <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-white">Website control panel</h1>
          <p className="mt-2 max-w-xl text-sm text-mist">See visitors and enquiries, and edit clients, contact details and page content. Saved changes go live on the website immediately.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/" target="_blank" className="rounded-full border border-white/15 px-4 py-2 text-sm text-foam hover:border-biolume/50">
            View website ↗
          </Link>
          <form action={logout}>
            <button className="rounded-full border border-white/15 px-4 py-2 text-sm text-mist hover:border-red-400/50 hover:text-red-300">Log out</button>
          </form>
        </div>
      </header>

      <AdminTabs
        tabs={[
          { id: "dashboard", label: "Dashboard", content: <Dashboard data={dashboard} clientsPage={settings.site.clientsPage} /> },
          { id: "enquiries", label: unread ? `Enquiries (${unread} new)` : "Enquiries", content: <EnquiriesPanel list={enquiries} /> },
          { id: "clients", label: "Clients", content: clientsPanel },
          { id: "contact", label: "Contact & Social", content: <ContactForm value={settings.contact} customized={customized.contact} /> },
          { id: "home", label: "Home Page Text", content: <HomeTextForm value={settings.home} customized={customized.home} /> },
          { id: "sections", label: "Home Sections", content: <SectionsForm value={settings.sections} customized={customized.sections} /> },
          { id: "settings", label: "Settings", content: <SiteSettingsForm value={settings.site} customized={customized.site} emailReady={emailReady} /> },
        ]}
      />
    </>
  );
}
