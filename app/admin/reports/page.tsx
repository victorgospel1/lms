"use client";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import { useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Card, Empty, Spinner, Table, Tabs, Badge } from "@/components/ui";
import { ClassReportView, ClassSelect, downloadCsv } from "@/components/reports";
import { Button } from "@/components/ui";

export default function AdminReports() {
  const [tab, setTab] = useState<"class" | "overview" | "teachers">("class");
  const [classId, setClassId] = useState("");
  const sel = ClassSelect({ value: classId, onChange: setClassId });
  const ov = useQ(api.reports.overview, tab === "class" ? "skip" : {});
  return (
    <Page title="Reports" sub="Class rankings, report cards, school-wide figures and teacher activity."
      actions={tab === "class" ? sel.node : undefined}>
      <div className="mb-5"><Tabs value={tab} onChange={setTab} items={[{ id: "class", label: "Class reports" }, { id: "overview", label: "School overview" }, { id: "teachers", label: "Teacher activity" }]} /></div>
      {tab === "class" && (sel.classes && sel.classes.length === 0 ? <Card><Empty icon="fa-school" title="No classes yet" /></Card> : <ClassReportView classId={sel.cid} />)}
      {tab !== "class" && !ov && <Spinner />}
      {tab === "overview" && ov && (
        <>
          <div className="mb-3 flex justify-end"><Button variant="outline" size="sm" onClick={() => downloadCsv("school-overview.csv", [["Class", "Students", "Average %", "Attendance %"], ...ov.classes.map((c) => [c.name, c.students, c.average, c.attendance])])}><i className="fa-solid fa-file-csv" /> Export CSV</Button></div>
          <Table head={["Class", "Students", "Average score", "Attendance"]} empty={ov.classes.length === 0 ? <Empty icon="fa-school" title="No classes yet" /> : null}>
            {ov.classes.map((c) => <tr key={c.name}><td className="font-medium">{c.name}</td><td>{c.students}</td><td>{c.average === null ? "—" : <Badge tone={c.average >= 50 ? "green" : "red"}>{c.average}%</Badge>}</td><td>{c.attendance === null ? "—" : `${c.attendance}%`}</td></tr>)}
          </Table>
        </>
      )}
      {tab === "teachers" && ov && (
        <>
          <div className="mb-3 flex justify-end"><Button variant="outline" size="sm" onClick={() => downloadCsv("teacher-activity.csv", [["Teacher", "Assignments", "Tests", "Graded", "Awaiting grading", "Test attempts"], ...ov.teachers.map((t) => [t.name, t.assignments, t.tests, t.graded, t.pendingGrading, t.testAttempts])])}><i className="fa-solid fa-file-csv" /> Export CSV</Button></div>
          <Table head={["Teacher", "Assignments set", "CBTs & exams", "Work graded", "Awaiting grading", "Test attempts"]} empty={ov.teachers.length === 0 ? <Empty icon="fa-chalkboard-user" title="No teachers yet" /> : null}>
            {ov.teachers.map((t) => <tr key={t.name}><td className="font-medium">{t.name}{!t.active && <span className="ml-2"><Badge tone="red">Disabled</Badge></span>}</td><td>{t.assignments}</td><td>{t.tests}</td><td>{t.graded}</td><td>{t.pendingGrading > 0 ? <Badge tone="yellow">{t.pendingGrading}</Badge> : 0}</td><td>{t.testAttempts}</td></tr>)}
          </Table>
        </>
      )}
    </Page>
  );
}
