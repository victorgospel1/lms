"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { fmtDateTime, toLocalInput, useM, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Badge, Button, Card, Confirm, Empty, Field, IconButton, Input, Modal, ProgressBar, Select, Spinner, Table, Textarea } from "@/components/ui";
import { uploadFile } from "@/lib/upload";
import { useToast } from "@/components/Toast";

export default function TeacherAssignments() {
  const list = useQ(api.assignments.teacherList);
  const teaching = useQ(api.academics.myTeaching);
  const create = useM(api.assignments.create);
  const remove = useM(api.assignments.remove);
  const gen = useM(api.files.generateUploadUrl);
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [del, setDel] = useState<{ _id: Id<"assignments">; title: string } | null>(null);
  const [pair, setPair] = useState("");
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [due, setDue] = useState(toLocalInput(Date.now() + 7 * 86_400_000));
  const [max, setMax] = useState("20");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const reset = () => { setTitle(""); setInstructions(""); setFile(null); setPair(""); };
  return (
    <Page title="Assignments" sub="Send work to a class, then mark what comes back." actions={<Button onClick={() => setOpen(true)}><i className="fa-solid fa-plus" /> New assignment</Button>}>
      {!list ? <Spinner /> : (
        <Table head={["Assignment", "Class", "Due", "Submitted", "Graded", ""]} empty={list.length === 0 ? <Empty icon="fa-file-pen" title="No assignments yet" hint="Create one and it is sent to every student in the class straight away." action={<Button onClick={() => setOpen(true)}>Create assignment</Button>} /> : null}>
          {list.map((a) => (
            <tr key={a._id}>
              <td><Link href={`/teacher/assignments/${a._id}`} className="font-medium hover:text-brand">{a.title}</Link><p className="text-xs text-muted">{a.subjectName} · out of {a.maxScore}</p></td>
              <td>{a.className}</td>
              <td className="text-xs">{fmtDateTime(a.dueDate)}{a.dueDate < Date.now() && <span className="ml-2"><Badge tone="gray">Closed</Badge></span>}</td>
              <td className="w-40"><span className="text-xs text-muted">{a.submitted}/{a.totalStudents}</span><div className="mt-1"><ProgressBar value={a.totalStudents ? (a.submitted / a.totalStudents) * 100 : 0} segments={1} /></div></td>
              <td>{a.submitted === 0 ? "—" : a.graded === a.submitted ? <Badge tone="green">All graded</Badge> : <Badge tone="yellow">{a.submitted - a.graded} to grade</Badge>}</td>
              <td><div className="flex justify-end gap-1.5"><Link href={`/teacher/assignments/${a._id}`}><Button size="sm" variant="soft">Open</Button></Link><IconButton icon="fa-trash" label="Delete" className="hover:!bg-red-100 hover:text-red-600" onClick={() => setDel({ _id: a._id, title: a.title })} /></div></td>
            </tr>
          ))}
        </Table>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="New assignment" footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button loading={busy} onClick={async () => {
        const t = teaching?.find((x) => `${x.classId}|${x.subjectId}` === pair);
        if (!t) return toast("Choose the class and subject.", "err");
        setBusy(true);
        try {
          let attachmentId: Id<"_storage"> | undefined;
          if (file) attachmentId = await uploadFile(() => gen({}), file);
          const ok = await create.run({ classId: t.classId, subjectId: t.subjectId, title, instructions, dueDate: new Date(due).getTime(), maxScore: Number(max), attachmentId, attachmentName: file?.name }, "Assignment sent to the class.");
          if (ok) { setOpen(false); reset(); }
        } catch (e) { toast((e as Error).message, "err"); }
        setBusy(false);
      }}><i className="fa-solid fa-paper-plane" /> Send to class</Button></>}>
        <div className="space-y-4">
          <Field label="Class and subject">
            <Select value={pair} onChange={(e) => setPair(e.target.value)}><option value="">Choose…</option>{(teaching ?? []).map((t) => <option key={`${t.classId}|${t.subjectId}`} value={`${t.classId}|${t.subjectId}`}>{t.className} — {t.subjectName}</option>)}</Select>
          </Field>
          {teaching && teaching.length === 0 && <p className="rounded-xl bg-sand px-4 py-3 text-xs text-amber-900">You have not been assigned to teach a subject in any class yet.</p>}
          <Field label="Title"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Fractions — exercise 3" /></Field>
          <Field label="Instructions"><Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={4} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Deadline"><Input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
            <Field label="Maximum score"><Input type="number" min={1} value={max} onChange={(e) => setMax(e.target.value)} /></Field>
          </div>
          <Field label="Attachment (optional)" hint="PDF, document or image, up to 15 MB"><Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
        </div>
      </Modal>
      <Confirm open={!!del} title={`Delete “${del?.title}”?`} body="The assignment and every submission and grade for it will be removed." onClose={() => setDel(null)} onConfirm={async () => { if (del && (await remove.run({ id: del._id }, "Assignment deleted."))) setDel(null); }} />
    </Page>
  );
}
