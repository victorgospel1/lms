"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { fmtDateTime, useM, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Badge, Button, Card, Empty, Modal, Spinner } from "@/components/ui";
import { LateCard } from "@/components/LateCard";

type T = NonNullable<ReturnType<typeof useQ<typeof api.cbt.studentList>>>[number];

export default function StudentCbts() {
  const list = useQ(api.cbt.studentList);
  const start = useM(api.cbt.start);
  const router = useRouter();
  const [confirm, setConfirm] = useState<T | null>(null);
  const [busy, setBusy] = useState(false);
  const go = async (t: T) => {
    setBusy(true);
    const id = await start.run({ cbtId: t._id as Id<"cbts"> });
    setBusy(false);
    if (id) router.push(`/student/cbts/take/${id}`);
  };
  return (
    <Page title="CBT & exams" sub="Timed tests that are marked for you automatically.">
      {!list ? <Spinner /> : list.length === 0 ? <Card><Empty icon="fa-laptop-code" title="No tests yet" hint="When a teacher publishes a CBT or exam for your class it will appear here." /></Card> : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {list.map((t) => {
            const left = t.maxAttempts - t.attemptsUsed;
            const missed = t.status === "closed" && !t.submitted && !t.activeAttemptId;
            if (missed) return <LateCard key={t._id} title={t.title} sub={`${t.subjectName} · closed ${fmtDateTime(t.endAt)}`} hint="You missed this one. Speak to your teacher." />;
            return (
              <div key={t._id} className="flex h-full flex-col rounded-3xl border border-line bg-white p-5">
                <div className="flex items-center justify-between">
                  <span className={`grid h-11 w-11 place-items-center rounded-xl text-ink/70 ${t.kind === "exam" ? "bg-sand" : "bg-light"}`}><i className="fa-solid fa-laptop-code" /></span>
                  {t.activeAttemptId ? <Badge tone="yellow">In progress</Badge> : t.status === "open" ? <Badge tone="green">Open</Badge> : t.status === "upcoming" ? <Badge tone="blue">Not open yet</Badge> : <Badge tone="gray">Closed</Badge>}
                </div>
                <h3 className="font-display mt-4 text-xl leading-snug">{t.title}</h3>
                <p className="mt-0.5 text-xs text-muted">{t.subjectName} · {t.kind === "exam" ? "Exam" : "CBT"}</p>
                <div className="mt-4 flex items-center gap-4 text-xs text-ink/70">
                  <span><i className="fa-regular fa-circle-question mr-1.5 text-muted" />{t.questionCount} questions</span>
                  <span><i className="fa-regular fa-clock mr-1.5 text-muted" />{t.durationMins} min</span>
                  <span><i className="fa-solid fa-star mr-1.5 text-muted" />{t.totalMarks} marks</span>
                </div>
                <p className="mt-3 text-xs text-muted">{t.status === "upcoming" ? `Opens ${fmtDateTime(t.startAt)}` : `${t.status === "closed" ? "Closed" : "Closes"} ${fmtDateTime(t.endAt)}`} · {Math.max(0, left)} attempt{left === 1 ? "" : "s"} left</p>
                <div className="mt-auto pt-5">
                  {t.submitted && t.bestAttemptId && (
                    <Link href={`/student/cbts/result/${t.bestAttemptId}`} className="mb-3 flex items-center justify-between rounded-2xl bg-light px-4 py-2.5 text-sm transition hover:bg-black/10"><span>{t.showResults ? <>Best score <b className="font-medium">{t.bestScore}/{t.bestTotal}</b></> : "Submitted"}</span><span className="text-xs text-ink/60">{t.showResults ? "Review" : "Details"} <i className="fa-solid fa-chevron-right ml-1 text-[9px]" /></span></Link>
                  )}
                  {t.activeAttemptId ? <Button className="w-full" onClick={() => router.push(`/student/cbts/take/${t.activeAttemptId}`)}>Continue test</Button>
                    : t.status === "open" && left > 0 ? <Button className="w-full" onClick={() => setConfirm(t)}>{t.submitted ? "Try again" : "Start test"}</Button>
                    : !t.submitted ? <p className="rounded-full bg-light py-2.5 text-center text-xs text-muted">{t.status === "upcoming" ? "Not open yet" : "No attempts left"}</p> : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <Modal open={!!confirm} onClose={() => setConfirm(null)} title={confirm?.title ?? ""} footer={<><Button variant="outline" onClick={() => setConfirm(null)}>Not yet</Button><Button loading={busy} onClick={() => confirm && go(confirm)}>Start now</Button></>}>
        {confirm && (
          <div className="space-y-3 text-sm">
            <p>You have <b>{confirm.durationMins} minutes</b> to answer <b>{confirm.questionCount} questions</b> ({confirm.totalMarks} marks). The timer starts as soon as you press <i>Start now</i> and does not pause if you leave.</p>
            {confirm.instructions && <p className="rounded-xl bg-page p-3">{confirm.instructions}</p>}
            <ul className="list-disc space-y-1 pl-5 text-muted"><li>Your answers are saved automatically as you go.</li><li>When time runs out, the test is submitted and marked automatically.</li></ul>
          </div>
        )}
      </Modal>
    </Page>
  );
}
