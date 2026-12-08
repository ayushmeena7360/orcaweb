import type { DashboardData, Ranked } from "./dashboard-data";

const card = "rounded-2xl border border-white/10 bg-white/[0.02] p-5 md:p-6";
const fmt = (n: number) => n.toLocaleString("en-IN");
const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (m < 60) return `${Math.max(1, m)} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
};

function Stat({ label, value, sub, tone = "text-white" }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className={card}>
      <p className="text-xs uppercase tracking-[0.14em] text-mist">{label}</p>
      <p className={`mt-3 font-[family-name:var(--font-display)] text-3xl font-bold ${tone}`}>{value}</p>
      {sub && <p className="mt-1.5 text-xs text-haze">{sub}</p>}
    </div>
  );
}

function List({ title, rows, empty, unit = "" }: { title: string; rows: Ranked; empty: string; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className={card}>
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-haze">{empty}</p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {rows.map((r) => (
            <li key={r.label} className="relative overflow-hidden rounded-lg px-3 py-2 text-sm">
              <span aria-hidden className="absolute inset-y-0 left-0 rounded-lg bg-sea/15" style={{ width: `${(r.value / max) * 100}%` }} />
              <span className="relative flex justify-between gap-4">
                <span className="truncate text-foam">{r.label}</span>
                <span className="shrink-0 tabular-nums text-mist">
                  {fmt(r.value)}
                  {unit}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** 30-day chart: bars = page views, line = visitors. */
function Chart({ series }: { series: DashboardData["series"] }) {
  const W = 720,
    H = 180,
    pad = 4;
  const max = Math.max(4, ...series.map((d) => d.views));
  const bw = W / series.length;
  const y = (v: number) => H - pad - (v / max) * (H - pad * 2);
  const line = series.map((d, i) => `${i ? "L" : "M"}${(i + 0.5) * bw},${y(d.visitors)}`).join("");
  const label = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return (
    <div className={card}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-white">Last 30 days</h3>
        <p className="flex gap-4 text-xs text-mist">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sea/50" /> Page views
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-biolume" /> Visitors
          </span>
        </p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-5 h-44 w-full" preserveAspectRatio="none" role="img" aria-label="Page views and visitors per day for the last 30 days">
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="rgba(255,255,255,0.06)" />
        ))}
        {series.map((d, i) => (
          <rect key={d.date} x={i * bw + bw * 0.18} width={bw * 0.64} y={y(d.views)} height={Math.max(0, H - pad - y(d.views))} rx="2" fill="rgba(6,182,212,0.45)">
            <title>{`${label(d.date)}: ${d.views} views, ${d.visitors} visitors`}</title>
          </rect>
        ))}
        <path d={line} fill="none" stroke="#67e8f9" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-2 flex justify-between text-[0.65rem] text-haze">
        <span>{label(series[0].date)}</span>
        <span>{label(series[Math.floor(series.length / 2)].date)}</span>
        <span>Today</span>
      </div>
    </div>
  );
}

export function Dashboard({ data, clientsPage }: { data: DashboardData; clientsPage: boolean }) {
  const change = data.prevMonthVisitors ? Math.round(((data.month.visitors - data.prevMonthVisitors) / data.prevMonthVisitors) * 100) : null;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Visitors today" value={fmt(data.today.visitors)} sub={`${fmt(data.today.views)} page views`} />
        <Stat label="Visitors · 7 days" value={fmt(data.week.visitors)} sub={`${fmt(data.week.views)} page views`} />
        <Stat
          label="Visitors · 30 days"
          value={fmt(data.month.visitors)}
          sub={change === null ? `${fmt(data.month.views)} page views` : `${change >= 0 ? "▲" : "▼"} ${Math.abs(change)}% vs previous 30 days`}
        />
        <Stat
          label="New enquiries"
          value={fmt(data.enquiries.unread)}
          sub={`${fmt(data.enquiries.week)} this week · ${fmt(data.enquiries.total)} total`}
          tone={data.enquiries.unread ? "text-biolume" : "text-white"}
        />
      </div>

      <Chart series={data.series} />

      <div className="grid gap-4 lg:grid-cols-2">
        <List title="Most viewed pages" rows={data.pages} empty="No visits recorded yet." />
        <List title="Where visitors come from" rows={data.refs} empty="No visits recorded yet." />
        <List title="Devices" rows={data.devices} empty="No visits recorded yet." unit=" visitors" />
        <List title="Client logo clicks" rows={data.clientClicks} empty="No logo clicks yet." unit=" clicks" />
      </div>

      <div className={card}>
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-sm font-semibold text-white">Latest enquiries</h3>
          <a href="#enquiries" className="text-xs text-biolume hover:underline">
            Open all →
          </a>
        </div>
        {data.enquiries.recent.length === 0 ? (
          <p className="mt-4 text-sm text-haze">No enquiries yet. Messages sent from the Contact Us and Let’s Discuss forms will appear here.</p>
        ) : (
          <ul className="mt-4 divide-y divide-white/[0.06]">
            {data.enquiries.recent.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  {e.status === "new" && <span className="h-2 w-2 shrink-0 rounded-full bg-biolume" aria-label="new" />}
                  <span className="truncate font-medium text-white">{e.name}</span>
                  <span className="truncate text-mist">· {e.services.slice(0, 2).join(", ") || e.source}</span>
                </span>
                <span className="text-xs text-haze">{ago(e.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-xs leading-relaxed text-haze">
        Clients: {data.clients.shown} shown of {data.clients.total}
        {data.clients.samples ? ` (${data.clients.samples} samples)` : ""} · Our Clients page is {clientsPage ? "on" : "off"}. Visitor numbers are counted
        privately on this server (no cookies, nothing personal stored); a visitor is counted once per day.
      </p>
    </div>
  );
}
