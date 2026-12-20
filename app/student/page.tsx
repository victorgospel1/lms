"use client";
import { api } from "../../convex/_generated/api";
import { fmtDateTime, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { ProgressBar, Spinner, Stat } from "@/components/ui";
import { RowsPanel, UsagePanel } from "@/components/dash";

export default function StudentHome() {
  const d = useQ(api.dashboard.student);
  return (
    <Page title="Dashboard" sub={d?.className}>
      {!d ? <Spinner /> : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Stat tone="mint" icon="fa-award" href="/student/results" label="Overall average" value={d.overall === null ? "—" : d.overall} unit={d.overall === null ? undefined : "%"} chip={<span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs">Grade {d.grade}</span>} foot={d.overall === null ? "Scores appear once work is graded" : "Across all your subjects"} />
            <Stat icon="fa-calendar-check" href="/student/assignments" label="Due in the next 7 days" value={d.dueThisWeek} foot={<><ProgressBar value={d.dueThisWeek === 0 ? 100 : 40} /><span className="mt-1.5 block">{d.dueThisWeek === 0 ? "Nothing pressing" : "Assignments and tests to finish"}</span></>} />
            <Stat tone="dashed" icon="fa-clipboard-user" href="/student/results" label="Attendance" value={d.attendance.rate === null ? "—" : d.attendance.rate} unit={d.attendance.rate === null ? undefined : "%"} foot={d.attendance.total ? `${d.attendance.absent} day${d.attendance.absent === 1 ? "" : "s"} absent of ${d.attendance.total}` : "No register taken yet"} />
          </div>
          <UsagePanel title="My progress" href="/student/results" linkLabel="All results" trend={d.trend} />
          <RowsPanel title="Coming up" href="/student/assignments" linkLabel="All assignments" empty="You're all caught up. New assignments and tests will appear here."
            rows={d.upcoming.map((u) => ({ key: u.kind + u.id, when: fmtDateTime(u.at), icon: u.kind === "assignment" ? "fa-file-pen" : "fa-laptop-code", iconTone: u.kind === "assignment" ? "bg-sand" : "bg-sky", title: u.title, sub: u.subject, detail: u.kind === "assignment" ? "Assignment" : u.kind === "exam" ? "Exam" : "CBT", status: { label: u.kind === "assignment" ? "Due" : "Open", tone: u.kind === "assignment" ? "yellow" as const : "blue" as const }, href: u.kind === "assignment" ? "/student/assignments" : "/student/cbts" }))} />
          <RowsPanel title="My subjects" href="/student/results" linkLabel="Full results" empty="Subjects appear when your teachers are assigned to your class."
            rows={d.subjects.map((s) => ({ key: s.subjectId, when: "Subject", icon: "fa-book-open", iconTone: "bg-mint", title: s.name, sub: s.teacherName, detail: s.overall === null ? "No score yet" : `${s.overall}% average`, status: { label: s.overall === null ? "—" : `Grade ${s.grade}`, tone: s.overall === null ? "gray" as const : s.overall >= 50 ? "green" as const : "red" as const } }))} />
        </>
      )}
    </Page>
  );
}
