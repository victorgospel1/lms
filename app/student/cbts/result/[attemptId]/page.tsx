"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Badge, Button, Card, Spinner, cx } from "@/components/ui";
import { gradeLetterClient } from "@/lib/grade";
import { Cheer } from "@/components/Cheer";
import { GOOD_MARK, PASS_MARK } from "@/lib/config";

export default function TestResult() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const r = useQ(api.cbt.result, { attemptId: attemptId as Id<"attempts"> });
  const key = `lms_cheer_${attemptId}`;
  const [cheer, setCheer] = useState(false);
  useEffect(() => {
    if (!r || r.pct === null) return;
    // Just submitted (?done=1): always celebrate. Otherwise only if this result was never celebrated before.
    const fresh = new URLSearchParams(window.location.search).get("done") === "1";
    let seen = false;
    try { seen = localStorage.getItem(key) === "1"; } catch {}
    if (fresh || !seen) {
      setCheer(true);
      if (fresh) window.history.replaceState(null, "", window.location.pathname);
    }
  }, [r, key]);
  return (
    <Page title={r?.title ?? "Result"} sub={r ? `${r.subjectName} · ${r.kind === "exam" ? "Exam" : "CBT"}` : undefined} actions={<Link href="/student/cbts"><Button variant="outline"><i className="fa-solid fa-arrow-left" /> All tests</Button></Link>}>
      {cheer && r && r.pct !== null && <Cheer pct={r.pct} tier={r.pct >= GOOD_MARK ? "good" : r.pct >= PASS_MARK ? "average" : "low"} storageKey={key} onDone={() => setCheer(false)} />}
      {!r ? <Spinner /> : r.pct === null ? (
        <Card className="mx-auto max-w-lg text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-mint text-xl"><i className="fa-solid fa-circle-check" /></span><h2 className="mt-4 text-xl font-medium">Submitted</h2><p className="mt-2 text-sm text-muted">Your answers were received and marked. Your teacher has chosen not to show scores for this test, so it will appear in your report card instead.</p></Card>
      ) : (
        <div className="mx-auto max-w-3xl space-y-4">
          <Card tone="mint" className="flex flex-wrap items-center justify-between gap-4 !p-7">
            <div><p className="text-sm text-ink/60">Your score</p><p className="mt-1 text-5xl tracking-tight">{r.score}<span className="text-2xl text-ink/60"> / {r.total}</span></p></div>
            <div className="flex gap-8 text-center"><div><p className="text-3xl">{r.pct}%</p><p className="text-xs text-ink/60">Percentage</p></div><div><p className="text-3xl">{gradeLetterClient(r.pct)}</p><p className="text-xs text-ink/60">Grade</p></div></div>
          </Card>
          <h2 className="pt-2 text-xl font-medium">Review your answers</h2>
          {r.review!.map((q, i) => (
            <Card key={i} className={cx("!p-5 border-l-4", q.correct ? "border-l-emerald-500" : "border-l-red-500")}>
              <div className="flex items-start justify-between gap-3"><p className="text-sm"><b className="mr-2 font-medium">{i + 1}.</b>{q.text}</p><Badge tone={q.correct ? "green" : "red"}>{q.correct ? `+${q.marks}` : "0"}</Badge></div>
              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div className={cx("rounded-xl px-3.5 py-2.5", q.correct ? "bg-emerald-50" : "bg-red-50")}><p className="text-[11px] text-muted">Your answer</p><p>{q.yourAnswer ?? <i className="text-muted">No answer</i>}</p></div>
                {!q.correct && <div className="rounded-xl bg-emerald-50 px-3.5 py-2.5"><p className="text-[11px] text-muted">Correct answer</p><p>{q.correctAnswer}</p></div>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}
