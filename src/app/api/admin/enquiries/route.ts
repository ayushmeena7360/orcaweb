import { connection } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { readEnquiries } from "@/lib/enquiries";

/** Admin-only CSV download of all enquiries (opens in Excel / Google Sheets). */
export async function GET() {
  await connection(); // per request: never prerender this at build time
  if (!(await isAdmin())) return new Response("Not found", { status: 404 });
  const list = await readEnquiries();
  // quote every cell; a leading = + - @ would run as a formula in spreadsheets, so neutralise it
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const rows = [
    ["Date", "Name", "Phone", "Email", "Services", "Message", "Form", "Status", "Email delivery"],
    ...list.map((e) => [
      new Date(e.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      e.name,
      e.phone,
      e.email,
      e.services.join(", "),
      e.message,
      e.source,
      e.status,
      e.email_status,
    ]),
  ];
  const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orcaweb-enquiries-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
