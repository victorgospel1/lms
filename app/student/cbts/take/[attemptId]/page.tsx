"use client";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { useM, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Badge, Button, Card, Input, Modal, Spinner, cx } from "@/components/ui";

const mmss = (s: number) => `${String(Math.floor(s / 3600) ? Math.floor(s / 3600) + ":" : "")}${String(Math.floor((s % 3600) / 60)).padStart(Math.floor(s / 3600) ? 2 : 1, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function TakeTest() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const aid = attemptId as Id<"attempts">;
  const router = useRouter();
  const data = useQ(api.cbt.attempt, { attemptId: aid });
  const save = useM(api.cbt.saveAnswers);
  const submit = useM(api.cbt.submit);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<"saved" | "saving" | "idle">("idle");
  const offset = useRef<number | null>(null);
  const loaded = useRef(false);
  const sent = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  useEffect(() => {
    if (!data || loaded.current) return;
    loaded.current = true;
    offset.current = data.serverNow - Date.now();
    setAnswers(data.answers);
  }, [data]);

  useEffect(() => { if (data?.submitted) router.replace(`/student/cbts/result/${attemptId}?done=1`); }, [data?.submitted, router, attemptId]);

  const finish = useCallback(async () => {
    if (sent.current) return;
    sent.current = true;
    setBusy(true);
    if (timer.current) clearTimeout(timer.current);
    try { await submit({ attemptId: aid, answers: answersRef.current }); } catch { sent.current = false; setBusy(false); return; }
    router.replace(`/student/cbts/result/${attemptId}?done=1`);
  }, [submit, aid, router, attemptId]);

  useEffect(() => {
    if (!data || data.submitted) return;
    const tick = () => {
      const now = Date.now() + (offset.current ?? 0);
      const s = Math.max(0, Math.ceil((data.deadline - now) / 1000));
      setLeft(s);
      if (s <= 0) finish();
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [data, finish]);

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (!sent.current) e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, []);

  const change = (qid: string, value: string) => {
    const next = { ...answersRef.current, [qid]: value };
    setAnswers(next);
    setSaved("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => { try { await save({ attemptId: aid, answers: next }); setSaved("saved"); } catch { setSaved("idle"); } }, 700);
  };

  if (!data) return <Page title="Loading test…"><Spinner /></Page>;
  if (data.submitted) return <Page title={data.title}><Spinner label="Opening your result…" /></Page>;
  const qs = data.questions;
  const q = qs[idx];
  const answered = qs.filter((x) => (answers[x.id] ?? "").trim() !== "").length;
  const low = left !== null && left <= 60;
  return (
    <Page title={data.title} sub={`${data.subjectName} · ${data.kind === "exam" ? "Exam" : "CBT"}`}
      actions={<span className={cx("flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium tabular-nums", low ? "animate-pulse bg-red-600 text-white" : "bg-ink text-white")}><i className="fa-regular fa-clock" />{left === null ? "--:--" : mmss(left)}</span>}>
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          {idx === 0 && data.instructions && <p className="rounded-xl bg-sand px-4 py-3 text-sm text-amber-900">{data.instructions}</p>}
          {q && (
            <Card className="!p-6">
              <div className="mb-4 flex items-center justify-between text-xs text-muted"><span>Question {idx + 1} of {qs.length}</span><span>{q.marks} mark{q.marks === 1 ? "" : "s"}</span></div>
              <p className="whitespace-pre-wrap text-lg leading-snug">{q.text}</p>
              <div className="mt-6 space-y-3">
                {q.type !== "short" ? q.options.map((o, k) => {
                  const on = answers[q.id] === String(k);
                  return (
                    <label key={k} className={cx("flex cursor-pointer items-center gap-4 rounded-2xl border-2 px-5 py-4 text-[15px] transition", on ? "border-brand bg-brand-soft" : "border-line hover:border-brand/40")}>
                      <input type="radio" name={q.id} className="sr-only" checked={on} onChange={() => change(q.id, String(k))} />
                      <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-medium", on ? "bg-brand text-white" : "bg-black/5 text-muted")}>{q.type === "tf" ? (k === 0 ? "T" : "F") : String.fromCharCode(65 + k)}</span>{o}
                    </label>
                  );
                }) : <Input value={answers[q.id] ?? ""} onChange={(e) => change(q.id, e.target.value)} placeholder="Type your answer" className="!py-3.5 !text-base" autoComplete="off" />}
              </div>
              {answers[q.id] && q.type !== "short" && <button className="mt-4 text-xs text-muted hover:text-ink" onClick={() => change(q.id, "")}>Clear my answer</button>}
            </Card>
          )}
          <div className="flex items-center justify-between">
            <Button variant="outline" disabled={idx === 0} onClick={() => setIdx(idx - 1)}><i className="fa-solid fa-arrow-left" /> Previous</Button>
            <span className="text-xs text-muted">{saved === "saving" ? "Saving…" : saved === "saved" ? <><i className="fa-solid fa-check text-brand" /> Answers saved</> : ""}</span>
            {idx < qs.length - 1 ? <Button onClick={() => setIdx(idx + 1)}>Next <i className="fa-solid fa-arrow-right" /></Button> : <Button onClick={() => setConfirm(true)}><i className="fa-solid fa-flag-checkered" /> Finish</Button>}
          </div>
        </div>
        <div>
          <Card className="lg:sticky lg:top-6">
            <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-medium">Questions</h3><Badge tone={answered === qs.length ? "green" : "gray"}>{answered}/{qs.length} answered</Badge></div>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-5">
              {qs.map((x, i) => {
                const done = (answers[x.id] ?? "").trim() !== "";
                return <button key={x.id} onClick={() => setIdx(i)} aria-label={`Question ${i + 1}${done ? " answered" : ""}`} className={cx("grid h-10 place-items-center rounded-xl text-sm transition", done ? "bg-brand text-white" : "bg-black/[0.05] text-ink/70 hover:bg-black/10", i === idx && "ring-2 ring-ink ring-offset-2")}>{i + 1}</button>;
              })}
            </div>
            <Button className="mt-5 w-full" onClick={() => setConfirm(true)}>Submit test</Button>
          </Card>
        </div>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Submit your test?" footer={<><Button variant="outline" onClick={() => setConfirm(false)}>Keep working</Button><Button loading={busy} onClick={finish}>Yes, submit</Button></>}>
        <p className="text-sm">{answered === qs.length ? "You have answered every question." : <>You have <b className="text-red-600">{qs.length - answered} unanswered</b> question{qs.length - answered === 1 ? "" : "s"}.</>} Once you submit, your test is marked straight away and you cannot change your answers.</p>
      </Modal>
    </Page>
  );
}
