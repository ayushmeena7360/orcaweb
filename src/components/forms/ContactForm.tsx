"use client";

import { useId, useRef, useState } from "react";
import { MagneticButton, Arrow } from "@/components/ui/Magnetic";
import { validateContact, type ContactPayload, type FieldErrors } from "@/lib/contact-schema";

type Status = "idle" | "sending" | "sent" | "error";

function Field({
  id,
  label,
  required,
  error,
  children,
  filled,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  filled: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="group/f relative">
      <div
        className={`relative rounded-2xl border bg-white/[0.025] transition-[border-color,background-color,box-shadow] duration-500 focus-within:border-biolume focus-within:bg-sea/[0.06] focus-within:shadow-[0_0_0_4px_rgba(34,211,238,0.12)] ${
          error ? "border-rose-400/70" : "border-white/10 hover:border-white/20"
        }`}
      >
        {children}
        <label
          htmlFor={id}
          className={`pointer-events-none absolute left-5 origin-left text-mist transition-all duration-300 ease-[var(--ease-expo)] group-focus-within/f:top-3 group-focus-within/f:text-[0.68rem] group-focus-within/f:tracking-[0.14em] group-focus-within/f:text-biolume ${
            filled ? "top-3 text-[0.68rem] tracking-[0.14em] uppercase" : "top-[1.15rem] text-base"
          } group-focus-within/f:uppercase`}
        >
          {label}
          {required ? <span className="text-biolume"> *</span> : <span className="text-haze"> (optional)</span>}
        </label>
      </div>
      <p id={`${id}-err`} role={error ? "alert" : undefined} className={`overflow-hidden pl-2 text-sm text-rose-300 transition-all duration-300 ${error ? "mt-2 max-h-10" : "max-h-0"}`}>
        {error}
      </p>
    </div>
  );
}

export function ContactForm({ source = "contact", serviceOptions }: { source?: ContactPayload["source"]; serviceOptions?: string[] }) {
  const uid = useId();
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState({ name: "", email: "", phone: "", message: "" });
  const [selected, setSelected] = useState<string[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [serverMsg, setServerMsg] = useState("");

  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = { ...values, [k]: e.target.value };
    setValues(next);
    if (touched[k]) setErrors(validateContact(next));
  };
  const blur = (k: string) => () => {
    setTouched((t) => ({ ...t, [k]: true }));
    setErrors(validateContact(values));
  };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const errs = validateContact(values);
    setErrors(errs);
    setTouched({ name: true, email: true, phone: true, message: true });
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setStatus("sending");
    setServerMsg("");
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/contact/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, services: selected, source, company: fd.get("company") ?? "" }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        setStatus("sent");
        setValues({ name: "", email: "", phone: "", message: "" });
        setSelected([]);
        setTouched({});
      } else {
        if (json.errors) setErrors(json.errors);
        setServerMsg(json.error || "Something went wrong. Please try again.");
        setStatus("error");
      }
    } catch {
      setServerMsg("Network error — please check your connection and try again.");
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="relative overflow-hidden rounded-[2rem] border border-biolume/40 bg-sea/[0.08] p-6 text-center md:p-14">
        <div aria-hidden className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-aqua to-tide shadow-[0_0_50px_-5px_#22d3ee]">
          <svg viewBox="0 0 24 24" className="h-9 w-9 text-white" fill="none" stroke="currentColor" strokeWidth="2.4">
            <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h3 className="mt-8 font-[family-name:var(--font-display)] text-3xl font-bold text-white">Message received.</h3>
        <p className="mx-auto mt-4 max-w-md text-mist">Thank you — our team will connect with you shortly. Your digital journey starts here.</p>
        <button type="button" onClick={() => setStatus("idle")} className="link-underline mt-8 text-sm text-biolume">
          Send another message
        </button>
      </div>
    );
  }

  const id = (k: string) => `${uid}-${k}`;
  const inputCls = "w-full bg-transparent px-5 pb-3 pt-7 text-base text-white outline-none placeholder:text-transparent";
  const err = (k: keyof FieldErrors) => (touched[k] ? errors[k] : undefined);

  return (
    <form ref={form} onSubmit={onSubmit} noValidate className="space-y-3.5 md:space-y-5" aria-describedby={serverMsg ? `${uid}-server` : undefined}>
      <div className="grid gap-3.5 md:grid-cols-2 md:gap-5">
        <Field id={id("name")} label="Name" required error={err("name")} filled={!!values.name}>
          <input
            id={id("name")}
            name="name"
            autoComplete="name"
            required
            value={values.name}
            onChange={set("name")}
            onBlur={blur("name")}
            aria-invalid={!!err("name")}
            aria-describedby={`${id("name")}-err`}
            className={inputCls}
            placeholder="Name"
          />
        </Field>
        <Field id={id("phone")} label="Phone" required error={err("phone")} filled={!!values.phone}>
          <input
            id={id("phone")}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            value={values.phone}
            onChange={set("phone")}
            onBlur={blur("phone")}
            aria-invalid={!!err("phone")}
            aria-describedby={`${id("phone")}-err`}
            className={inputCls}
            placeholder="Phone"
          />
        </Field>
      </div>
      <Field id={id("email")} label="Email" error={err("email")} filled={!!values.email}>
        <input
          id={id("email")}
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={set("email")}
          onBlur={blur("email")}
          aria-invalid={!!err("email")}
          aria-describedby={`${id("email")}-err`}
          className={inputCls}
          placeholder="Email"
        />
      </Field>

      {serviceOptions && (
        <fieldset className="rounded-2xl border border-white/10 p-3.5 md:p-5">
          <legend className="px-2 text-eyebrow text-biolume">Service Interested</legend>
          <div className="mt-2 flex flex-wrap gap-1.5 md:gap-2">
            {serviceOptions.map((s) => {
              const on = selected.includes(s);
              return (
                <label
                  key={s}
                  className={`cursor-pointer select-none rounded-full border px-3 py-1.5 text-xs transition-all md:px-4 md:py-2 md:text-sm duration-300 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-biolume ${
                    on ? "border-biolume bg-sea/25 text-white shadow-[0_0_20px_-6px_#22d3ee]" : "border-white/12 text-mist hover:border-white/30 hover:text-foam"
                  }`}
                >
                  <input
                    type="checkbox"
                    name="services"
                    value={s}
                    checked={on}
                    onChange={() => setSelected((cur) => (on ? cur.filter((x) => x !== s) : [...cur, s]))}
                    className="sr-only"
                  />
                  {on && <span aria-hidden>✓ </span>}
                  {s}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <Field id={id("message")} label="Message" error={err("message")} filled={!!values.message}>
        <textarea
          id={id("message")}
          name="message"
          rows={5}
          value={values.message}
          onChange={set("message")}
          onBlur={blur("message")}
          aria-invalid={!!err("message")}
          aria-describedby={`${id("message")}-err`}
          className={`${inputCls} resize-y`}
          placeholder="Message"
        />
      </Field>

      {/* honeypot */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor={id("company")}>Company</label>
        <input id={id("company")} name="company" tabIndex={-1} autoComplete="off" />
      </div>

      {status === "error" && serverMsg && (
        <p id={`${uid}-server`} role="alert" className="rounded-2xl border border-rose-400/40 bg-rose-500/10 px-5 py-4 text-sm text-rose-200">
          {serverMsg}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <p className="text-xs text-haze">
          <span className="text-biolume">*</span> Required. We never share your details.
        </p>
        <MagneticButton type="submit" disabled={status === "sending"} className="md:!px-9 md:!py-5 md:text-base">
          {status === "sending" ? (
            <>
              <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Sending…
            </>
          ) : (
            <>
              Send <Arrow />
            </>
          )}
        </MagneticButton>
      </div>
    </form>
  );
}
