"use client";
import { api } from "../../convex/_generated/api";
import { fmtDateTime, useQ } from "@/lib/hooks";
import { ROLE_LABEL } from "@/lib/config";
import { Page } from "@/components/Shell";
import { ProgressBar, Spinner, Stat } from "@/components/ui";
import { RowsPanel, UsagePanel } from "@/components/dash";

const ICON = { student: "fa-user-graduate", teacher: "fa-chalkboard-user", parent: "fa-people-roof", admin: "fa-user-shield" } as const;
const TONE = { student: "bg-sky", teacher: "bg-sand", parent: "bg-mint", admin: "bg-light" } as const;

export default function AdminHome() {
  const d = useQ(api.dashboard.admin);
  return (
    <Page title="Dashboard">
      {!d ? <Spinner /> : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Stat tone="mint" icon="fa-user-graduate" href="/admin/users" label="Students" value={d.counts.students} chip={<span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs">{d.counts.classes} classes</span>} foot={`${d.counts.teachers} teachers · ${d.counts.parents} parents`} />
            <Stat icon="fa-laptop-code" href="/admin/reports" label="Open CBTs & exams" value={d.counts.openTests} foot={<><ProgressBar value={Math.min(100, d.counts.openAssignments * 20)} /><span className="mt-1.5 block">{d.counts.openAssignments} assignments open for submission</span></>} />
            <Stat tone="dashed" icon="fa-clipboard-user" href="/admin/reports" label="Attendance today" value={d.attendanceToday === null ? "—" : d.attendanceToday} unit={d.attendanceToday === null ? undefined : "%"} foot={d.attendanceToday === null ? "No register taken yet today" : "Present or late, from today's registers"} />
          </div>
          <UsagePanel title="School performance" href="/admin/reports" linkLabel="All reports" trend={d.trend} />
          <RowsPanel title="Recently added" href="/admin/users" linkLabel="All users" empty="No users yet. Add your first teacher or student."
            rows={d.recentUsers.map((u) => ({ key: u._id, when: fmtDateTime(u.createdAt), icon: ICON[u.role], iconTone: TONE[u.role], title: u.name, sub: ROLE_LABEL[u.role], person: u.name, detail: u.email ?? u.username, status: { label: u.active ? "Active" : "Disabled", tone: u.active ? "green" : "red" } }))} />
        </>
      )}
    </Page>
  );
}
