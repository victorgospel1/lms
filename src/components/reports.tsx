"use client";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { useQ } from "@/lib/hooks";
import { Avatar, Badge, Button, Card, Empty, Modal, Select, Spinner, Table } from "./ui";
import { GradeChip, ReportCard } from "./shared";

export function downloadCsv(name: string, rows: (string | number | null)[][]) {
  const esc = (v: string | number | null) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const blob = new Blob(["\ufeff" + rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function ClassSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const classes = useQ(api.academics.classOptions);
  const cid = value || classes?.[0]?._id || "";
  return { cid, node: <Select value={cid} onChange={(e) => onChange(e.target.value)} className="!w-48">{(classes ?? []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</Select>, classes };
}

export function ClassReportView({ classId }: { classId: string }) {
  const r = useQ(api.reports.classReport, classId ? { classId: classId as Id<"classes"> } : "skip");
  const [open, setOpen] = useState<{ id: Id<"users">; name: string } | null>(null);
  if (!classId) return <Card><Empty icon="fa-school" title="No class available" hint="Classes appear here once you are assigned to them." /></Card>;
  if (!r) return <Spinner />;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card tone="mint"><p className="text-sm text-ink/60">Class average</p><p className="mt-2 text-3xl">{r.average === null ? "—" : `${r.average}%`}</p></Card>
        <Card><p className="text-sm text-ink/60">Pass rate (40%+)</p><p className="mt-2 text-3xl">{r.passRate === null ? "—" : `${r.passRate}%`}</p></Card>
        <Card tone="dashed"><p className="text-sm text-ink/60">Students</p><p className="mt-2 text-3xl">{r.students.length}</p></Card>
      </div>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Ranking — {r.className}</h3>
        <Button variant="outline" size="sm" onClick={() => downloadCsv(`${r.className}-results.csv`, [["Position", "Name", "Username", "Average %", "Grade", "Attendance %"], ...r.students.map((s) => [s.position, s.name, s.username, s.overall, s.grade, s.attendance])])}><i className="fa-solid fa-file-csv" /> Export CSV</Button>
      </div>
      <Table head={["Position", "Student", "Average", "Grade", "Attendance", ""]} empty={r.students.length === 0 ? <Empty icon="fa-user-graduate" title="No students in this class" /> : null}>
        {r.students.map((s) => (
          <tr key={s.studentId}>
            <td className="w-24 font-medium">{s.position ?? "—"}</td>
            <td><div className="flex items-center gap-3"><Avatar name={s.name} size={32} />{s.name}</div></td>
            <td>{s.overall === null ? "—" : `${s.overall}%`}</td>
            <td><GradeChip grade={s.grade} /></td>
            <td>{s.attendance === null ? "—" : `${s.attendance}%`}</td>
            <td className="text-right"><Button size="sm" variant="soft" onClick={() => setOpen({ id: s.studentId, name: s.name })}>Report card</Button></td>
          </tr>
        ))}
      </Table>
      {r.subjectAverages.length > 0 && (
        <>
          <h3 className="text-lg font-medium">Subject averages</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {r.subjectAverages.map((s) => <Card key={s.name} className="!p-4"><p className="text-sm text-muted">{s.name}</p><p className="mt-1 flex items-baseline gap-2 text-2xl">{s.average === null ? "—" : `${s.average}%`}<Badge tone="gray">{s.grade}</Badge></p></Card>)}
          </div>
        </>
      )}
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""} wide>{open && <ReportCard studentId={open.id} />}</Modal>
    </div>
  );
}
