"use client";
import Link from "next/link";
import { api } from "../../convex/_generated/api";
import { useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Card, Empty, Spinner, Stat } from "@/components/ui";
import { RowsPanel, UsagePanel } from "@/components/dash";

export default function ParentHome() {
  const d = useQ(api.dashboard.parent);
  return (
    <Page title="Dashboard">
      {!d ? <Spinner /> : d.children.length === 0 ? (
        <Card><Empty icon="fa-child-reaching" title="No children linked yet" hint="Ask the school administrator to link your children to your account." /></Card>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {d.children.slice(0, 3).map((c, i) => (
              <Link key={c._id} href={`/parent/results?child=${c._id}`} className="block h-full">
                <Stat tone={(["mint", "white", "dashed"] as const)[i % 3]} icon="fa-child-reaching" label={c.name} value={c.overall === null ? "—" : c.overall} unit={c.overall === null ? undefined : "%"} chip={<span className="rounded-full bg-black/10 px-2.5 py-0.5 text-xs">Grade {c.grade}</span>} foot={`${c.className} · attendance ${c.attendance === null ? "—" : `${c.attendance}%`}`} />
              </Link>
            ))}
          </div>
          <UsagePanel title="Progress" href="/parent/results" linkLabel="All results" trend={d.trend} />
          <RowsPanel title="My children" href="/parent/results" linkLabel="Results & attendance" empty=""
            rows={d.children.map((c) => ({ key: c._id, when: c.className, icon: "fa-child-reaching", iconTone: "bg-sky", title: c.name, sub: `${c.subjects} subject${c.subjects === 1 ? "" : "s"}`, person: c.name, detail: c.attendance === null ? "No attendance yet" : `${c.attendance}% attendance`, status: { label: c.overall === null ? "—" : `${c.overall}% ${c.grade}`, tone: c.overall === null ? "gray" as const : c.overall >= 50 ? "green" as const : "red" as const }, href: `/parent/results?child=${c._id}` }))} />
        </>
      )}
    </Page>
  );
}
