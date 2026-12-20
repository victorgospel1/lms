"use client";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { fmtDateTime, useM, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Badge, Button, Card, Empty, Field, Input, Modal, Spinner, Tabs, Textarea } from "@/components/ui";
import { uploadFile } from "@/lib/upload";
import { useToast } from "@/components/Toast";
import { LateCard } from "@/components/LateCard";

type A = NonNullable<ReturnType<typeof useQ<typeof api.assignments.studentList>>>[number];

export default function StudentAssignments() {
  const list = useQ(api.assignments.studentList);
  const [tab, setTab] = useState<"todo" | "done">("todo");
  const [open, setOpen] = useState<A | null>(null);
  const todo = (list ?? []).filter((a) => !a.submission);
  const done = (list ?? []).filter((a) => a.submission);
  const shown = tab === "todo" ? todo : done;
  const now = Date.now();
  return (
    <Page title="Assignments" sub="Work from your teachers. Submit before the deadline.">
      <div className="mb-5"><Tabs value={tab} onChange={setTab} items={[{ id: "todo", label: "To do", count: todo.length }, { id: "done", label: "Submitted", count: done.length }]} /></div>
      {!list ? <Spinner /> : shown.length === 0 ? <Card><Empty icon={tab === "todo" ? "fa-mug-hot" : "fa-file-pen"} title={tab === "todo" ? "Nothing to do right now" : "You haven't submitted anything yet"} hint="New assignments from your teachers appear here." /></Card> : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((a) => {
            const overdue = !a.submission && a.dueDate < now;
            if (overdue) return <LateCard key={a._id} onClick={() => setOpen(a)} title={a.title} sub={`${a.subjectName} · was due ${fmtDateTime(a.dueDate)}`} hint="You can still submit it late" />;
            return (
              <button key={a._id} onClick={() => setOpen(a)} className="flex h-full flex-col rounded-3xl border border-line bg-white p-5 text-left transition hover:shadow-md">
                <div className="flex w-full items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-sand text-ink/70"><i className="fa-solid fa-file-pen" /></span>
                  {a.submission ? (a.submission.score !== undefined ? <Badge tone="green">{a.submission.score}/{a.maxScore}</Badge> : <Badge tone="yellow">Awaiting grade</Badge>) : <Badge tone="blue">Open</Badge>}
                </div>
                <h3 className="font-display mt-4 text-xl leading-snug">{a.title}</h3>
                <p className="mt-0.5 text-xs text-muted">{a.subjectName} · {a.teacherName}</p>
                <p className="mt-auto pt-5 text-xs text-ink/70"><i className="fa-regular fa-clock mr-1.5 text-muted" />Due {fmtDateTime(a.dueDate)}{a.submission?.late ? " · submitted late" : ""}</p>
              </button>
            );
          })}
        </div>
      )}
      {open && <Detail a={list?.find((x) => x._id === open._id) ?? open} onClose={() => setOpen(null)} />}
    </Page>
  );
}

function Detail({ a, onClose }: { a: A; onClose: () => void }) {
  const submit = useM(api.assignments.submit);
  const gen = useM(api.files.generateUploadUrl);
  const toast = useToast();
  const [text, setText] = useState(a.submission?.text ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const graded = a.submission?.score !== undefined;
  return (
    <Modal open onClose={onClose} title={a.title} wide footer={graded ? <Button onClick={onClose}>Close</Button> : <><Button variant="outline" onClick={onClose}>Close</Button><Button loading={busy} onClick={async () => {
      setBusy(true);
      try {
        const fileId = file ? await uploadFile(() => gen({}), file) : undefined;
        const r = await submit.run({ assignmentId: a._id as Id<"assignments">, text, fileId, fileName: file?.name }, a.submission ? "Submission updated." : "Submitted. Well done!");
        if (r?.late) toast("This was submitted after the deadline.", "err");
        if (r) onClose();
      } catch (e) { toast((e as Error).message, "err"); }
      setBusy(false);
    }}><i className="fa-solid fa-paper-plane" /> {a.submission ? "Update submission" : "Submit"}</Button></>}>
      <div className="space-y-4">
        <p className="text-xs text-muted">{a.subjectName} · {a.teacherName} · due {fmtDateTime(a.dueDate)} · out of {a.maxScore}</p>
        {a.instructions && <p className="whitespace-pre-wrap rounded-xl bg-page p-4 text-sm">{a.instructions}</p>}
        {a.attachmentUrl && <a href={a.attachmentUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-brand hover:underline"><i className="fa-solid fa-paperclip" />{a.attachmentName ?? "Download attachment"}</a>}
        {graded ? (
          <div className="rounded-2xl bg-mint/60 p-5">
            <p className="text-sm text-ink/60">Your score</p><p className="text-3xl">{a.submission!.score} <span className="text-base text-ink/60">/ {a.maxScore}</span></p>
            {a.submission!.feedback && <p className="mt-3 text-sm"><b className="font-medium">Teacher&apos;s feedback:</b> {a.submission!.feedback}</p>}
            {a.submission!.text && <p className="mt-3 whitespace-pre-wrap rounded-xl bg-white/70 p-3 text-sm">{a.submission!.text}</p>}
          </div>
        ) : (
          <>
            {a.submission && <p className="rounded-xl bg-sand px-4 py-3 text-xs text-amber-900">Submitted {fmtDateTime(a.submission.submittedAt)}{a.submission.late ? " (late)" : ""}. You can still update it until your teacher grades it.</p>}
            <Field label="Your answer"><Textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your answer here…" /></Field>
            <Field label={a.submission?.fileName ? `Attach a file (current: ${a.submission.fileName})` : "Attach a file (optional)"} hint="PDF, document or photo of your work, up to 15 MB"><Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
          </>
        )}
      </div>
    </Modal>
  );
}
