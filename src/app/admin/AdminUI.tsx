"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { addClient, deleteClient, login, moveClient, toggleClient, updateClient, type FormState } from "./actions";

const input =
  "mt-2 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-haze focus:border-biolume/60";
const label = "block text-xs font-medium uppercase tracking-[0.14em] text-mist";
const btn =
  "inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-sea to-tide px-6 py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-50";

function Notice({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="text-sm text-red-300">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm text-emerald-300">{state.ok}</p>;
  return null;
}

/* ── login ── */

export function LoginForm({ configProblem }: { configProblem: string | null }) {
  const [state, action, pending] = useActionState(login, {});
  return (
    <div className="mx-auto max-w-sm pt-[8vh]">
      <p className="text-eyebrow text-biolume">ORCAWEB Admin</p>
      <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-white">Sign in</h1>
      {configProblem ? (
        <div className="mt-8 rounded-2xl border border-amber-300/30 bg-amber-300/[0.06] p-5 text-sm leading-relaxed text-amber-100">
          <p className="font-semibold">Admin login is not set up on this server yet.</p>
          <p className="mt-2 text-amber-100/80">{configProblem}</p>
          <p className="mt-2 text-amber-100/80">Add the values to the server environment (.env.local), then restart. Steps: README → “Admin panel”.</p>
        </div>
      ) : (
        <form action={action} className="mt-8 space-y-5">
          <label className={label}>
            Password
            <input name="password" type="password" required autoComplete="current-password" autoFocus className={input} />
          </label>
          <Notice state={state} />
          <button disabled={pending} className={`${btn} w-full`}>
            {pending ? "Checking…" : "Sign in"}
          </button>
        </form>
      )}
    </div>
  );
}

/* ── logo picker with live preview ── */

function LogoField({ required, current }: { required?: boolean; current?: string }) {
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);
  const shown = preview ?? current;
  return (
    <div>
      <span className={label}>Logo {required ? "" : <span className="normal-case tracking-normal text-haze">(leave empty to keep)</span>}</span>
      <div className="mt-2 flex items-center gap-4">
        <div className="grid h-16 w-28 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#eef8fb] p-2">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className="max-h-full max-w-full object-contain" />
          ) : (
            <span className="text-[0.65rem] text-slate-400">preview</span>
          )}
        </div>
        <input
          name="logo"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml"
          required={required}
          onChange={(e) => {
            const f = e.target.files?.[0];
            setPreview(f ? URL.createObjectURL(f) : null);
          }}
          className="block w-full text-sm text-mist file:mr-4 file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-sm file:text-white hover:file:bg-white/15"
        />
      </div>
      <p className="mt-2 text-xs text-haze">PNG with transparent background works best. Max 1.5 MB.</p>
    </div>
  );
}

/* ── add ── */

export function AddClientForm() {
  const [state, action, pending] = useActionState(addClient, {});
  // a fresh form (fields + logo preview) after every successful add
  return (
    <form key={state.ok ? state.at : 0} action={action} className="mt-6 grid gap-6 rounded-2xl border border-white/10 bg-white/[0.02] p-6 md:grid-cols-2 md:p-8">
      <label className={label}>
        Client name
        <input name="name" required maxLength={80} placeholder="e.g. Acme Foods" className={input} />
      </label>
      <label className={label}>
        Work link <span className="normal-case tracking-normal text-haze">(optional)</span>
        <input name="url" inputMode="url" maxLength={500} placeholder="https://… or a page here, e.g. /services/seo/" className={input} />
      </label>
      <div className="md:col-span-2">
        <LogoField required />
      </div>
      <div className="flex flex-wrap items-center gap-6 md:col-span-2">
        <label className="flex items-center gap-2 text-sm text-foam">
          <input type="checkbox" name="visible" defaultChecked className="h-4 w-4 accent-cyan-400" />
          Show on website
        </label>
        <button disabled={pending} className={btn}>
          {pending ? "Uploading…" : "Add client"}
        </button>
        <Notice state={state} />
      </div>
    </form>
  );
}

/* ── one row: view / edit ── */

type Row = { id: string; name: string; url: string; visible: boolean; src: string; sample?: boolean };

export function ClientRow({ client: c, first, last }: { client: Row; first: boolean; last: boolean }) {
  const [editing, setEditing] = useState(false);
  const [busy, start] = useTransition();
  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const res = await updateClient(prev, fd);
    if (res.ok) setEditing(false);
    return res;
  }, {});

  const small = "rounded-full border border-white/12 px-3 py-1.5 text-xs text-mist transition-colors hover:border-biolume/50 hover:text-white disabled:opacity-30";

  return (
    <li className={`rounded-2xl border border-white/10 bg-white/[0.02] p-4 transition-opacity ${busy ? "opacity-50" : ""}`}>
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid h-14 w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#eef8fb] p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.src} alt="" className={`max-h-full max-w-full object-contain ${c.visible ? "" : "opacity-40 grayscale"}`} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-white">
            {c.name}
            {c.sample && <span className="ml-2 rounded-full bg-amber-300/15 px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-wider text-amber-200">Sample</span>}
            {!c.visible && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-wider text-mist">Hidden</span>}
          </p>
          {c.url ? (
            <a href={c.url} target="_blank" rel="noopener noreferrer" className="block truncate text-xs text-biolume/80 hover:text-biolume">
              {c.url.startsWith("/") ? "This site: " : ""}
              {c.url}
            </a>
          ) : (
            <p className="text-xs text-haze">No link (logo not clickable)</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-label={`Move ${c.name} up`} disabled={first || busy} onClick={() => start(() => moveClient(c.id, -1))} className={small}>
            ↑
          </button>
          <button type="button" aria-label={`Move ${c.name} down`} disabled={last || busy} onClick={() => start(() => moveClient(c.id, 1))} className={small}>
            ↓
          </button>
          <button type="button" disabled={busy} onClick={() => start(() => toggleClient(c.id))} className={small}>
            {c.visible ? "Hide" : "Show"}
          </button>
          <button type="button" onClick={() => setEditing((v) => !v)} className={small}>
            {editing ? "Close" : "Edit"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (confirm(`Delete “${c.name}” and its logo? This cannot be undone.`)) start(() => deleteClient(c.id));
            }}
            className={`${small} hover:!border-red-400/60 hover:!text-red-300`}
          >
            Delete
          </button>
        </div>
      </div>

      {editing && (
        <form action={action} className="mt-5 grid gap-5 border-t border-white/10 pt-5 md:grid-cols-2">
          <input type="hidden" name="id" value={c.id} />
          <label className={label}>
            Client name
            <input name="name" required maxLength={80} defaultValue={c.name} className={input} />
          </label>
          <label className={label}>
            Work link <span className="normal-case tracking-normal text-haze">(optional)</span>
            <input name="url" inputMode="url" maxLength={500} defaultValue={c.url} className={input} />
          </label>
          <div className="md:col-span-2">
            <LogoField current={c.src} />
          </div>
          <div className="flex flex-wrap items-center gap-6 md:col-span-2">
            <label className="flex items-center gap-2 text-sm text-foam">
              <input type="checkbox" name="visible" defaultChecked={c.visible} className="h-4 w-4 accent-cyan-400" />
              Show on website
            </label>
            <button disabled={pending} className={btn}>
              {pending ? "Saving…" : "Save changes"}
            </button>
            <Notice state={state} />
          </div>
        </form>
      )}
    </li>
  );
}
