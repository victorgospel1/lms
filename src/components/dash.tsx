"use client";
import { CountUp } from "@/components/motion";
import Link from "next/link";
import { Avatar } from "./ui";
import { cx } from "./ui";

export function PillLink({ href, label }: { href: string; label: string }) {
  return <Link href={href} className="inline-flex items-center gap-1.5 rounded-full border border-ink/70 px-3.5 py-1 text-xs transition hover:bg-ink hover:text-white">{label}<i className="fa-solid fa-chevron-right text-[9px]" /></Link>;
}
export const SeeAll = ({ href, label = "See all" }: { href: string; label?: string }) => <PillLink href={href} label={label} />;

export function usageFromTrend(trend: { series: { name: string; data: number[] }[] }) {
  const last = (i: number) => Math.round(trend.series[i]?.data[trend.series[i].data.length - 1] ?? 0);
  const a = last(0), c = last(1);
  const has = trend.series.some((s) => s.data.some((v) => v > 0));
  const both = a > 0 && c > 0 ? (a + c) / 2 : Math.max(a, c);
  const value = Math.round(both);
  const band = value >= 70 ? "Excellent" : value >= 60 ? "Very good" : value >= 50 ? "Good" : value >= 40 ? "Fair" : "Needs attention";
  return { a, c, value, has, band };
}

/** "Plan & Usage" panel: title + pill link, hatched progress bar, two grey tiles. */
export function UsagePanel({ title, href, linkLabel, trend, aLabel = "Assignments", cLabel = "CBTs & exams" }: { title: string; href: string; linkLabel: string; trend: { series: { name: string; data: number[] }[] }; aLabel?: string; cLabel?: string }) {
  const u = usageFromTrend(trend);
  return (
    <div className="anim-up mt-5 grid gap-5 rounded-3xl border border-line p-5 md:grid-cols-[1fr_auto] md:items-center">
      <div>
        <div className="flex flex-wrap items-center gap-4"><h2 className="text-xl font-normal tracking-tight">{title}</h2><PillLink href={href} label={linkLabel} /></div>
        <p className="mt-4 text-[15px]">{u.has ? u.band : "No scores yet"}{u.has && <span className="ml-2 text-sm text-muted">average {u.value}%</span>}</p>
        <div className="mt-2 h-8 overflow-hidden rounded-md bg-[repeating-linear-gradient(135deg,#c9cddb_0,#c9cddb_1px,transparent_1px,transparent_5px)]">
          <div className="grow-x h-full rounded-md bg-accent transition-all" style={{ width: `${u.has ? Math.max(3, u.value) : 0}%` }} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[[aLabel, u.a], [cLabel, u.c]].map(([l, v]) => (
          <div key={l as string} className="min-w-[130px] rounded-2xl bg-light px-4 py-3"><p className="text-xs">{l}</p><p className="mt-1.5 font-display text-[44px] font-light leading-none">{u.has ? <CountUp value={v as number} /> : "—"}<span className="ml-1 text-xs text-muted">/100</span></p></div>
        ))}
      </div>
    </div>
  );
}

export type Row = { key: string; when: string; icon: string; iconTone?: string; title: string; sub?: string; person?: string; detail?: string; status?: { label: string; tone: "green" | "yellow" | "red" | "blue" | "gray" }; href?: string };
const ICOCOL: Record<string, string> = { "bg-sky": "text-blue-600", "bg-sand": "text-orange-500", "bg-mint": "text-amber-500", "bg-light": "text-ink" };
const TONE = { green: "bg-emerald-100 text-emerald-800", yellow: "bg-sand text-amber-900", red: "bg-red-100 text-red-700", blue: "bg-sky text-sky-900", gray: "bg-black/5 text-ink/70" };

/** "Last files" style list: date, icon + title, person, detail, status — rows separated by hairlines. */
export function RowsPanel({ title, href, linkLabel, rows, empty }: { title: string; href: string; linkLabel: string; rows: Row[]; empty: string }) {
  return (
    <div className="anim-up mt-5 rounded-3xl border border-line p-5">
      <div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-normal tracking-tight">{title}</h2><PillLink href={href} label={linkLabel} /></div>
      {rows.length === 0 ? <p className="border-t border-line py-10 text-center text-sm text-muted">{empty}</p> : (
        <div className="rows-in border-t border-line">
          {rows.map((r) => {
            const inner = (
              <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 border-b border-line py-3 last:border-0 md:grid-cols-[130px_1.4fr_1fr_1fr_110px]">
                <span className="hidden text-xs text-muted md:block">{r.when}</span>
                <span className={cx("grid h-9 w-9 place-items-center text-2xl md:hidden", ICOCOL[r.iconTone ?? "bg-sky"])}><i className={`fa-solid ${r.icon}`} /></span>
                <span className="flex min-w-0 items-center gap-3"><span className={cx("hidden h-9 w-7 shrink-0 place-items-center text-2xl md:grid", ICOCOL[r.iconTone ?? "bg-sky"])}><i className={`fa-solid ${r.icon}`} /></span><span className="min-w-0"><span className="block truncate text-xs">{r.title}</span>{r.sub && <span className="block truncate text-[11px] text-muted">{r.sub}</span>}</span></span>
                <span className="hidden items-center gap-2.5 text-xs md:flex">{r.person && <><Avatar name={r.person} size={30} /><span className="truncate">{r.person}</span></>}</span>
                <span className="hidden truncate text-xs underline underline-offset-2 md:block">{r.detail}</span>
                <span className="justify-self-end">{r.status && <span className={cx("rounded-md px-2 py-0.5 text-[10px] font-medium uppercase", TONE[r.status.tone])}>{r.status.label}</span>}</span>
              </div>
            );
            return r.href ? <Link key={r.key} href={r.href} className="block transition hover:bg-black/[0.02]">{inner}</Link> : <div key={r.key}>{inner}</div>;
          })}
        </div>
      )}
    </div>
  );
}
