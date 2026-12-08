import "server-only";
import { dayKey, readAnalytics, type Day } from "@/lib/analytics";
import type { Client } from "@/lib/clients-store";
import type { Enquiry } from "@/lib/enquiries";

export type Ranked = { label: string; value: number }[];
export type DashboardData = {
  today: { visitors: number; views: number };
  week: { visitors: number; views: number };
  month: { visitors: number; views: number };
  prevMonthVisitors: number;
  series: { date: string; views: number; visitors: number }[];
  pages: Ranked;
  refs: Ranked;
  devices: Ranked;
  clientClicks: Ranked;
  enquiries: { total: number; unread: number; week: number; recent: Enquiry[] };
  clients: { shown: number; total: number; samples: number };
};

const lastDays = (n: number, from = new Date()) =>
  Array.from({ length: n }, (_, i) => dayKey(new Date(from.getTime() - (n - 1 - i) * 86_400_000)));

const rank = (days: Day[], key: "pages" | "refs" | "devices" | "clicks", top = 8): Ranked => {
  const sum: Record<string, number> = {};
  for (const d of days) for (const [k, v] of Object.entries(d[key] ?? {})) sum[k] = (sum[k] ?? 0) + v;
  return Object.entries(sum)
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([label, value]) => ({ label, value }));
};

export async function buildDashboard(enquiries: Enquiry[], clients: Client[]): Promise<DashboardData> {
  const all = await readAnalytics();
  const get = (k: string): Day => all[k] ?? { views: 0, visitors: 0, pages: {}, refs: {}, devices: {}, clicks: {} };
  const month = lastDays(30);
  const prev = lastDays(30, new Date(Date.now() - 30 * 86_400_000));
  const total = (keys: string[]) => keys.reduce((a, k) => ({ visitors: a.visitors + get(k).visitors, views: a.views + get(k).views }), { visitors: 0, views: 0 });
  const monthDays = month.map(get);
  const names = new Map(clients.map((c) => [`client:${c.id}`, c.name]));
  const weekAgo = Date.now() - 7 * 86_400_000;

  return {
    today: total(month.slice(-1)),
    week: total(month.slice(-7)),
    month: total(month),
    prevMonthVisitors: total(prev).visitors,
    series: month.map((date) => ({ date, views: get(date).views, visitors: get(date).visitors })),
    pages: rank(monthDays, "pages"),
    refs: rank(monthDays, "refs"),
    devices: rank(monthDays, "devices", 3),
    clientClicks: rank(monthDays, "clicks").map((r) => ({ label: names.get(r.label) ?? "(removed client)", value: r.value })),
    enquiries: {
      total: enquiries.length,
      unread: enquiries.filter((e) => e.status === "new").length,
      week: enquiries.filter((e) => new Date(e.at).getTime() > weekAgo).length,
      recent: enquiries.slice(0, 5),
    },
    clients: { shown: clients.filter((c) => c.visible).length, total: clients.length, samples: clients.filter((c) => c.sample).length },
  };
}
