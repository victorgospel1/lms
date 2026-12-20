"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { fmtDateTime, useM, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Avatar, Badge, Button, Card, Input, Spinner, Table } from "@/components/ui";

type Row = NonNullable<ReturnType<typeof useQ<typeof api.assignments.detail>>>["rows"][number];

function GradeRow({ row, max }: { row: Row; max: number }) {
  const grade = useM(api.assignments.grade);
  const s = row.submission;
  const [score, setScore] = useState(s?.score !== undefined ? String(s.score) : "");
  const [fb, setFb] = useState(s?.feedback ?? "");
  const [open, setOpen] = useState(false);
  return (
    <>
      <tr>
        <td><div className="flex items-center gap-3"><Avatar name={row.name} size={32} /><div><p className="font-medium">{row.name}</p><p className="font-mono text-[11px] text-muted">{row.username}</p></div></div></td>
        <td>{s ? <><span className="text-xs">{fmtDateTime(s.submittedAt)}</span>{s.late && <span className="ml-2"><Badge tone="red">Late</Badge></span>}</> : <Badge tone="gray">Not submitted</Badge>}</td>
        <td>{s ? (s.score !== undefined ? <Badge tone="green">{s.score}/{max}</Badge> : <Badge tone="yellow">Needs grading</Badge>) : "—"}</td>
        <td className="text-right">{s && <Button size="sm" variant={s.score === undefined ? "primary" : "soft"} onClick={() => setOpen(!open)}>{open ? "Close" : s.score === undefined ? "Grade" : "Review"}</Button>}</td>
      </tr>
      {open && s && (
        <tr className="!bg-page/60">
          <td colSpan={4} className="!py-4">
            <div className="grid gap-4 md:grid-cols-[1fr_280px]">
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted">Student&apos;s work</p>
                {s.text && <p className="whitespace-pre-wrap rounded-xl border border-line bg-white p-4 text-sm">{s.text}</p>}
                {s.fileUrl && <a href={s.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm text-brand hover:underline"><i className="fa-solid fa-paperclip" />{s.fileName ?? "Attachment"}</a>}
              </div>
              <div className="space-y-3 rounded-xl border border-line bg-white p-4">
                <label className="block text-xs font-medium text-muted">Score (out of {max})<Input type="number" min={0} max={max} value={score} onChange={(e) => setScore(e.target.value)} className="mt-1.5" /></label>
                <label className="block text-xs font-medium text-muted">Feedback<Input value={fb} onChange={(e) => setFb(e.target.value)} placeholder="Optional comment" className="mt-1.5" /></label>
                <Button className="w-full" onClick={async () => { if (score !== "" && (await grade.run({ submissionId: s._id as Id<"submissions">, score: Number(score), feedback: fb }, "Grade saved."))) setOpen(false); }}>Save grade</Button>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export default function AssignmentDetail() {
  const { id } = useParams<{ id: string }>();
  const d = useQ(api.assignments.detail, { id: id as Id<"assignments"> });
  return (
    <Page title={d?.title ?? "Assignment"} sub={d ? `${d.className} · ${d.subjectName} · due ${fmtDateTime(d.dueDate)} · out of ${d.maxScore}` : undefined} actions={<Link href="/teacher/assignments"><Button variant="outline"><i className="fa-solid fa-arrow-left" /> All assignments</Button></Link>}>
      {!d ? <Spinner /> : (
        <div className="space-y-5">
          {(d.instructions || d.attachmentUrl) && (
            <Card>
              {d.instructions && <p className="whitespace-pre-wrap text-sm">{d.instructions}</p>}
              {d.attachmentUrl && <a href={d.attachmentUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm text-brand hover:underline"><i className="fa-solid fa-paperclip" />{d.attachmentName}</a>}
            </Card>
          )}
          <Table head={["Student", "Submitted", "Score", ""]}>{d.rows.map((r) => <GradeRow key={r.studentId} row={r} max={d.maxScore} />)}</Table>
        </div>
      )}
    </Page>
  );
}
