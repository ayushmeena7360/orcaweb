/** Shared validation for the contact forms (client + server). Mirrors the live forms:
 *  Name required, Phone required, Email optional, Message optional, services optional. */
export type ContactPayload = {
  name: string;
  email: string;
  phone: string;
  message: string;
  services: string[];
  source: "contact" | "lets-discuss";
  /** honeypot — must stay empty */
  company?: string;
};

export type FieldErrors = Partial<Record<"name" | "email" | "phone" | "message", string>>;

/** Untrusted input → string (anything else becomes ""). */
export const str = (v: unknown) => (typeof v === "string" ? v : "");

export function validateContact(p: Partial<ContactPayload>): FieldErrors {
  const e: FieldErrors = {};
  const name = str(p.name).trim();
  const email = str(p.email).trim();
  const phone = str(p.phone).trim();
  const message = str(p.message).trim();
  if (name.length < 2) e.name = "Please enter your name.";
  else if (name.length > 100) e.name = "That name is a little long.";
  if (!phone) e.phone = "Please enter a phone number so we can reach you.";
  else if (!/^\+?[\d\s\-()]{7,20}$/.test(phone) || phone.replace(/\D/g, "").length < 7) e.phone = "Please enter a valid phone number.";
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))) e.email = "Please enter a valid email address.";
  if (message.length > 4000) e.message = "Please keep your message under 4000 characters.";
  return e;
}
