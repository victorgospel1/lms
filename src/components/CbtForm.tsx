"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { toLocalInput, useM, useQ } from "@/lib/hooks";
import { Badge, Button, Card, Field, IconButton, Input, Select, Textarea, cx } from "./ui";
import { useToast } from "./Toast";

export type QType = "mcq" | "tf" | "short";
export type QDraft = { id: string; type: QType; text: string; options: string[]; answer: string; marks: number };
export type CbtDraft = {
  classId: string; subjectId: string; kind: "cbt" | "exam"; title: string; instructions: string; durationMins: number;
  startAt: number; endAt: number; maxAttempts: number; shuffle: boolean; showResults: boolean; published: boolean; questions: QDraft[];
};

const uid = () => Math.random().toString(36).slice(2, 10);
export const blankQuestion = (type: QType): QDraft =>
  type === "mcq" ? { id: uid(), type, text: "", options: ["", "", "", ""], answer: "0", marks: 1 }
  : type === "tf" ? { id: uid(), type, text: "", options: ["True", "False"], answer: "0", marks: 1 }
  : { id: uid(), type, text: "", options: [], answer: "", marks: 1 };

export function emptyCbt(): CbtDraft {
  const now = Date.now();
  return { classId: "", subjectId: "", kind: "cbt", title: "", instructions: "", durationMins: 30, startAt: now, endAt: now + 7 * 86_400_000, maxAttempts: 1, shuffle: true, showResults: true, published: false, questions: [blankQuestion("mcq")] };
}

export function CbtForm({ id, initial, locked }: { id?: Id<"cbts">; initial: CbtDraft; locked: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const teaching = useQ(api.academics.myTeaching);
  const create = useM(api.cbt.create);
  const update = useM(api.cbt.update);
  const [d, setD] = useState<CbtDraft>(initial);
  const [busy, setBusy] = useState<"draft" | "publish" | null>(null);
  const set = <K extends keyof CbtDraft>(k: K, v: CbtDraft[K]) => setD((x) => ({ ...x, [k]: v }));
  const setQ = (i: number, patch: Partial<QDraft>) => setD((x) => ({ ...x, questions: x.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) }));
  const move = (i: number, dir: -1 | 1) => setD((x) => {
    const qs = [...x.questions]; const j = i + dir;
    if (j < 0 || j >= qs.length) return x;
    [qs[i], qs[j]] = [qs[j], qs[i]];
    return { ...x, questions: qs };
  });
  const total = d.questions.reduce((s, q) => s + (Number(q.marks) || 0), 0);
  const save = async (publish: boolean) => {
    if (!d.classId || !d.subjectId) return toast("Choose the class and subject.", "err");
    setBusy(publish ? "publish" : "draft");
    const body = {
      classId: d.classId as Id<"classes">, subjectId: d.subjectId as Id<"subjects">, kind: d.kind, title: d.title, instructions: d.instructions,
      durationMins: Number(d.durationMins), startAt: d.startAt, endAt: d.endAt, maxAttempts: Number(d.maxAttempts), shuffle: d.shuffle, showResults: d.showResults,
      published: publish || d.published, questions: d.questions.map((q) => ({ ...q, marks: Number(q.marks) })),
    };
    const r = id ? await update.run({ id, ...body }, publish ? "Saved and published." : "Saved.") : await create.run(body, publish ? "Published to the class." : "Draft saved.");
    setBusy(null);
    if (r) router.push("/teacher/cbts");
  };
  return (
    <div className="space-y-5">
      {locked && <p className="rounded-xl bg-sand px-4 py-3 text-sm text-amber-900"><i className="fa-solid fa-lock mr-2" />Students have already started this test, so its questions are locked. You can still change the schedule and settings.</p>}
      <Card>
        <h2 className="mb-4 text-base font-medium">Test settings</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Class and subject">
            <Select value={`${d.classId}|${d.subjectId}`} disabled={locked} onChange={(e) => { const [c, s] = e.target.value.split("|"); setD({ ...d, classId: c, subjectId: s }); }}>
              <option value="|">Choose…</option>{(teaching ?? []).map((t) => <option key={`${t.classId}|${t.subjectId}`} value={`${t.classId}|${t.subjectId}`}>{t.className} — {t.subjectName}</option>)}
            </Select>
          </Field>
          <Field label="Type"><Select value={d.kind} onChange={(e) => set("kind", e.target.value as "cbt" | "exam")}><option value="cbt">CBT / quiz (continuous assessment)</option><option value="exam">Exam (counts 60%)</option></Select></Field>
          <Field label="Title"><Input value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Week 5 quiz" /></Field>
          <Field label="Duration (minutes)"><Input type="number" min={1} value={d.durationMins} onChange={(e) => set("durationMins", Number(e.target.value))} /></Field>
          <Field label="Opens"><Input type="datetime-local" value={toLocalInput(d.startAt)} onChange={(e) => e.target.value && set("startAt", new Date(e.target.value).getTime())} /></Field>
          <Field label="Closes"><Input type="datetime-local" value={toLocalInput(d.endAt)} onChange={(e) => e.target.value && set("endAt", new Date(e.target.value).getTime())} /></Field>
          <Field label="Attempts allowed"><Input type="number" min={1} max={10} value={d.maxAttempts} onChange={(e) => set("maxAttempts", Number(e.target.value))} /></Field>
          <div className="space-y-2.5 pt-6 text-sm md:col-span-2">
            <label className="flex items-center gap-3"><input type="checkbox" className="accent-brand" checked={d.shuffle} onChange={(e) => set("shuffle", e.target.checked)} />Shuffle the question order for each student</label>
            <label className="flex items-center gap-3"><input type="checkbox" className="accent-brand" checked={d.showResults} onChange={(e) => set("showResults", e.target.checked)} />Show students their score and the correct answers after submitting</label>
          </div>
          <div className="md:col-span-3"><Field label="Instructions for students (optional)"><Textarea value={d.instructions} onChange={(e) => set("instructions", e.target.value)} rows={2} /></Field></div>
        </div>
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-medium">Questions <span className="ml-1 text-base font-normal text-muted">{d.questions.length} · {total} mark{total === 1 ? "" : "s"}</span></h2>
        {!locked && <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => set("questions", [...d.questions, blankQuestion("mcq")])}><i className="fa-solid fa-list-ul" /> Multiple choice</Button>
          <Button variant="outline" size="sm" onClick={() => set("questions", [...d.questions, blankQuestion("tf")])}><i className="fa-solid fa-circle-half-stroke" /> True / False</Button>
          <Button variant="outline" size="sm" onClick={() => set("questions", [...d.questions, blankQuestion("short")])}><i className="fa-solid fa-i-cursor" /> Short answer</Button>
        </div>}
      </div>

      {d.questions.map((q, i) => (
        <Card key={q.id} className={cx(locked && "pointer-events-none opacity-75")}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-full bg-brand-soft text-sm font-medium text-brand-dark">{i + 1}</span><Badge tone="blue">{q.type === "mcq" ? "Multiple choice" : q.type === "tf" ? "True / False" : "Short answer"}</Badge></div>
            <div className="flex items-center gap-1.5">
              <label className="mr-2 flex items-center gap-2 text-xs text-muted">Marks<Input type="number" min={1} value={q.marks} onChange={(e) => setQ(i, { marks: Number(e.target.value) })} className="!w-16 !py-1.5" /></label>
              <IconButton icon="fa-arrow-up" label="Move up" onClick={() => move(i, -1)} /><IconButton icon="fa-arrow-down" label="Move down" onClick={() => move(i, 1)} />
              <IconButton icon="fa-trash" label="Delete question" className="hover:!bg-red-100 hover:text-red-600" onClick={() => set("questions", d.questions.filter((_, j) => j !== i))} />
            </div>
          </div>
          <Textarea value={q.text} onChange={(e) => setQ(i, { text: e.target.value })} rows={2} placeholder="Type the question…" />
          {q.type === "mcq" && (
            <div className="mt-3 space-y-2">
              <p className="text-xs text-muted">Tick the correct option.</p>
              {q.options.map((o, k) => (
                <div key={k} className="flex items-center gap-3">
                  <input type="radio" name={`c${q.id}`} className="h-4 w-4 accent-brand" aria-label={`Option ${k + 1} is correct`} checked={q.answer === String(k)} onChange={() => setQ(i, { answer: String(k) })} />
                  <Input value={o} onChange={(e) => setQ(i, { options: q.options.map((x, j) => (j === k ? e.target.value : x)) })} placeholder={`Option ${String.fromCharCode(65 + k)}`} />
                  {q.options.length > 2 && <IconButton icon="fa-xmark" label="Remove option" onClick={() => setQ(i, { options: q.options.filter((_, j) => j !== k), answer: q.answer === String(k) ? "0" : Number(q.answer) > k ? String(Number(q.answer) - 1) : q.answer })} />}
                </div>
              ))}
              {q.options.length < 6 && <Button size="sm" variant="ghost" onClick={() => setQ(i, { options: [...q.options, ""] })}><i className="fa-solid fa-plus" /> Add option</Button>}
            </div>
          )}
          {q.type === "tf" && (
            <div className="mt-3 flex gap-3">{["True", "False"].map((l, k) => (
              <label key={l} className={cx("flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm", q.answer === String(k) ? "border-brand bg-brand-soft" : "border-line")}><input type="radio" name={`c${q.id}`} className="accent-brand" checked={q.answer === String(k)} onChange={() => setQ(i, { answer: String(k) })} />{l} is correct</label>
            ))}</div>
          )}
          {q.type === "short" && (
            <div className="mt-3"><Field label="Correct answer" hint="Marking ignores capital letters and extra spaces. Separate several accepted answers with | (for example: Abuja | abuja fct)."><Input value={q.answer} onChange={(e) => setQ(i, { answer: e.target.value })} /></Field></div>
          )}
        </Card>
      ))}
      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink px-5 py-3 text-white shadow-xl">
        <span className="text-sm text-white/70">{d.questions.length} question{d.questions.length === 1 ? "" : "s"} · {total} marks · {d.published ? "Published" : "Draft"}</span>
        <div className="flex gap-2">
          <Button variant="outline" className="!border-white/20 !bg-transparent !text-white hover:!bg-white/10" onClick={() => router.push("/teacher/cbts")}>Cancel</Button>
          <Button variant="outline" loading={busy === "draft"} onClick={() => save(false)}>{d.published ? "Save changes" : "Save draft"}</Button>
          {!d.published && <Button loading={busy === "publish"} onClick={() => save(true)}><i className="fa-solid fa-paper-plane" /> Publish to class</Button>}
        </div>
      </div>
    </div>
  );
}
