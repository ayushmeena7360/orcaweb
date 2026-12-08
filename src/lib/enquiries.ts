import "server-only";
import { randomBytes } from "node:crypto";
import { readJson, updateJson } from "./data-dir";

/**
 * Contact-form submissions, kept in <DATA_DIR>/enquiries.json so they're visible in /admin
 * even when email delivery is down or not set up. Admin-only; never served publicly.
 */
export type DeliveryStatus = "sent" | "failed" | "off";
export type Enquiry = {
  id: string;
  at: string;
  name: string;
  email: string;
  phone: string;
  services: string[];
  message: string;
  source: string;
  status: "new" | "read";
  email_status: DeliveryStatus;
};

const FILE = "enquiries.json";
const MAX = 5000;

export async function readEnquiries(): Promise<Enquiry[]> {
  const list = await readJson<Enquiry[]>(FILE);
  return Array.isArray(list) ? list : [];
}

export function addEnquiry(e: Omit<Enquiry, "id" | "status" | "email_status">): Promise<Enquiry> {
  const entry: Enquiry = { ...e, id: randomBytes(9).toString("hex"), status: "new", email_status: "off" };
  return updateJson<Enquiry[], Enquiry>(FILE, () => [], (list) => {
    list.unshift(entry);
    if (list.length > MAX) list.length = MAX;
    return entry;
  });
}

export function patchEnquiry(id: string, patch: Partial<Pick<Enquiry, "status" | "email_status">>) {
  return updateJson<Enquiry[], boolean>(FILE, () => [], (list) => {
    const e = list.find((x) => x.id === id);
    if (e) Object.assign(e, patch);
    return !!e;
  });
}

export function markAllRead() {
  return updateJson<Enquiry[], void>(FILE, () => [], (list) => list.forEach((e) => (e.status = "read")));
}

export function removeEnquiry(id: string) {
  return updateJson<Enquiry[], void>(FILE, () => [], (list) => {
    const i = list.findIndex((x) => x.id === id);
    if (i >= 0) list.splice(i, 1);
  });
}
