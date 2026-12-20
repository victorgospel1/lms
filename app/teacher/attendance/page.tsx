"use client";
import { useEffect, useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { todayStr, useM, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Avatar, Badge, Button, Card, Empty, Input, Spinner, Table, Tabs, cx } from "@/components/ui";
import { ClassSelect } from "@/components/reports";
import { useToast } from "@/components/Toast";

type Status = "present" | "absent" | "late" | "excused";
const OPTS: { v: Status; label: string; on: string }[] = [
  { v: "present", label: "Present", on: "bg-emerald-600 text-white" },
  { v: "late", label: "Late", on: "bg-amber-500 text-white" },
  { v: "absent", label: "Absent", on: "bg-red-600 text-white" },
  { v: "excused", label: "Excused", on: "bg-sky-600 text-white" },
];

export default function Attendance() {
  const [classId, setClassId] = useState("");
  const sel = ClassSelect({ value: classId, onChange: setClassId });
  const [date, setDate] = useState(todayStr());
  const [tab, setTab] = useState<"register" | "summary">("register");
  const toast = useToast();
  const roster = useQ(api.attendance.roster, sel.cid ? { classId: sel.cid as Id<"classes">, date } : "skip");
  const summary = useQ(api.attendance.classSummary, sel.cid && tab === "summary" ? { classId: sel.cid as Id<"classes"> } : "skip");
  const save = useM(api.attendance.save);
  const [marks, setMarks] = useState<Record<string, Status>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!roster) return;
    const m: Record<string, Status> = {};
    for (const s of roster.students) if (s.status) m[s.studentId] = s.status;
    setMarks(m);
  }, [roster]);
  const counts = OPTS.map((o) => ({ ...o, n: Object.values(marks).filter((x) => x === o.v).length }));
  return (
    <Page title="Attendance" sub="Take the register for a class and see attendance rates." actions={sel.node}>
      <div className="mb-5"><Tabs value={tab} onChange={setTab} items={[{ id: "register", label: "Register" }, { id: "summary", label: "Summary" }]} /></div>
      {sel.classes && sel.classes.length === 0 ? <Card><Empty icon="fa-clipboard-user" title="No classes assigned yet" /></Card> : tab === "register" ? (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Input type="date" value={date} max={todayStr()} onChange={(e) => e.target.value && setDate(e.target.value)} className="!w-44" />
            <Button variant="soft" onClick={() => setMarks(Object.fromEntries((roster?.students ?? []).map((s) => [s.studentId, "present" as Status])))}>Mark everyone present</Button>
            {roster?.taken && <Badge tone="green">Register already taken — editing</Badge>}
            <div className="ml-auto flex gap-3 text-xs text-muted">{counts.map((c) => <span key={c.v}>{c.label}: <b className="text-ink">{c.n}</b></span>)}</div>
          </div>
          {!roster ? <Spinner /> : roster.students.length === 0 ? <Card><Empty icon="fa-user-graduate" title="No students in this class" /></Card> : (
            <>
              <div className="space-y-2">
                {roster.students.map((s) => (
                  <div key={s.studentId} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3">
                    <div className="flex items-center gap-3"><Avatar name={s.name} size={36} /><div><p className="text-sm font-medium">{s.name}</p><p className="font-mono text-[11px] text-muted">{s.username}</p></div></div>
                    <div className="inline-flex gap-1 rounded-xl bg-black/[0.04] p-1" role="group" aria-label={`Attendance for ${s.name}`}>
                      {OPTS.map((o) => <button key={o.v} onClick={() => setMarks({ ...marks, [s.studentId]: o.v })} aria-pressed={marks[s.studentId] === o.v} className={cx("rounded-lg px-3 py-1.5 text-xs transition", marks[s.studentId] === o.v ? o.on : "text-muted hover:bg-white")}>{o.label}</button>)}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex justify-end"><Button loading={busy} onClick={async () => {
                const missing = roster.students.filter((s) => !marks[s.studentId]).length;
                if (missing) return toast(`Mark ${missing} more student${missing === 1 ? "" : "s"} before saving.`, "err");
                setBusy(true);
                await save.run({ classId: sel.cid as Id<"classes">, date, records: roster.students.map((s) => ({ studentId: s.studentId as Id<"users">, status: marks[s.studentId] })) }, "Register saved.");
                setBusy(false);
              }}><i className="fa-solid fa-floppy-disk" /> Save register</Button></div>
            </>
          )}
        </>
      ) : !summary ? <Spinner /> : (
        <>
          <p className="mb-3 text-sm text-muted">{summary.days} register{summary.days === 1 ? "" : "s"} taken for this class.</p>
          <Table head={["Student", "Present", "Late", "Absent", "Excused", "Rate"]} empty={summary.rows.length === 0 ? <Empty icon="fa-user-graduate" title="No students in this class" /> : null}>
            {summary.rows.map((r) => <tr key={r.studentId}><td><div className="flex items-center gap-3"><Avatar name={r.name} size={30} />{r.name}</div></td><td>{r.present}</td><td>{r.late}</td><td>{r.absent}</td><td>{r.excused}</td><td>{r.rate === null ? "—" : <Badge tone={r.rate >= 75 ? "green" : r.rate >= 50 ? "yellow" : "red"}>{r.rate}%</Badge>}</td></tr>)}
          </Table>
        </>
      )}
    </Page>
  );
}
