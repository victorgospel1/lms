"use client";
import { api } from "../../convex/_generated/api";
import { fmtDateTime, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { ProgressBar, Spinner, Stat } from "@/components/ui";
import { RowsPanel, UsagePanel } from "@/components/dash";

export default function TeacherHome() {
  const d = useQ(api.dashboard.teacher);
  return (
    <Page title="Dashboard">
      {!d ? <Spinner /> : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Stat tone="mint" icon="fa-user-graduate" href="/teacher/classes" label="My students" value={d.counts.students} chip={<span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs">{d.counts.classes} class{d.counts.classes === 1 ? "" : "es"}</span>} foot="Across all the classes you teach" />
            <Stat icon="fa-file-pen" href="/teacher/assignments" label="Waiting to be graded" value={d.counts.pendingGrading} foot={<><ProgressBar value={d.counts.pendingGrading === 0 ? 100 : Math.max(5, 100 - d.counts.pendingGrading * 10)} /><span className="mt-1.5 block">{d.counts.pendingGrading === 0 ? "You're all caught up" : "Submissions need your marks"}</span></>} />
            <Stat tone="dashed" icon="fa-laptop-code" href="/teacher/cbts" label="Open CBTs & exams" value={d.counts.openTests} foot={`${d.counts.openAssignments} assignment${d.counts.openAssignments === 1 ? "" : "s"} still open`} />
          </div>
          <UsagePanel title="Class performance" href="/teacher/reports" linkLabel="Class reports" trend={d.trend} />
          <RowsPanel title="Need review" href="/teacher/assignments" linkLabel="All assignments" empty="Nothing to grade right now. New submissions will show up here."
            rows={d.needReview.map((s) => ({ key: s.submissionId, when: fmtDateTime(s.submittedAt), icon: "fa-file-pen", iconTone: "bg-sand", title: s.title, sub: "Assignment", person: s.studentName, detail: "Open to grade", status: { label: "To grade", tone: "yellow" as const }, href: `/teacher/assignments/${s.assignmentId}` }))} />
        </>
      )}
    </Page>
  );
}
