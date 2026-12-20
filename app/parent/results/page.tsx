"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { fmtDate, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { ReportCard } from "@/components/shared";
import { Badge, Card, Empty, Select, Spinner } from "@/components/ui";

function Inner() {
  const kids = useQ(api.dashboard.childOptions);
  const params = useSearchParams();
  const [sel, setSel] = useState(params.get("child") ?? "");
  const id = (sel || kids?.[0]?._id) as Id<"users"> | undefined;
  const att = useQ(api.reports.attendanceOf, id ? { studentId: id } : "skip");
  return (
    <Page title="Results & attendance" sub="Report card and attendance record." actions={kids && kids.length > 1 ? <Select value={id ?? ""} onChange={(e) => setSel(e.target.value)} className="!w-52">{kids.map((k) => <option key={k._id} value={k._id}>{k.name}</option>)}</Select> : undefined}>
      {!kids ? <Spinner /> : kids.length === 0 || !id ? <Card><Empty icon="fa-child-reaching" title="No children linked yet" hint="Ask the school administrator to link your children to your account." /></Card> : (
        <div className="space-y-6">
          <ReportCard key={id} studentId={id} />
          <div className="no-print">
            <h2 className="mb-3 text-xl font-medium">Recent attendance</h2>
            {!att ? <Spinner /> : att.log.length === 0 ? <Card><Empty icon="fa-clipboard-user" title="No attendance recorded yet" /></Card> : (
              <div className="flex flex-wrap gap-2">{att.log.slice(0, 30).map((l) => <span key={l.date} className="rounded-xl bg-white px-3 py-2 text-xs"><span className="mr-2 text-muted">{fmtDate(new Date(l.date).getTime())}</span><Badge tone={l.status === "present" ? "green" : l.status === "absent" ? "red" : l.status === "late" ? "yellow" : "blue"}>{l.status}</Badge></span>)}</div>
            )}
          </div>
        </div>
      )}
    </Page>
  );
}
export default function ParentResults() { return <Suspense fallback={<Spinner />}><Inner /></Suspense>; }
