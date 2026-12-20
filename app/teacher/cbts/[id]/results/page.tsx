"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { fmtDateTime, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Avatar, Badge, Button, Card, Empty, Spinner, Table } from "@/components/ui";
import { downloadCsv } from "@/components/reports";

export default function CbtResults() {
  const { id } = useParams<{ id: string }>();
  const r = useQ(api.cbt.results, { id: id as Id<"cbts"> });
  return (
    <Page title={r?.title ?? "Results"} sub={r ? `${r.className} · ${r.subjectName} · ${r.totalMarks} marks` : undefined}
      actions={<><Link href="/teacher/cbts"><Button variant="outline"><i className="fa-solid fa-arrow-left" /> All tests</Button></Link>{r && <Button variant="outline" onClick={() => downloadCsv(`${r.title}-results.csv`, [["Student", "Username", "Score", "Out of", "Percent", "Attempts"], ...r.rows.map((x) => [x.name, x.username, x.score, x.total ?? r.totalMarks, x.pct, x.attempts])])}><i className="fa-solid fa-file-csv" /> Export CSV</Button>}</>}>
      {!r ? <Spinner /> : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card tone="mint"><p className="text-sm text-ink/60">Submitted</p><p className="mt-2 text-3xl">{r.stats.submitted}<span className="text-base text-ink/60"> / {r.stats.students}</span></p></Card>
            <Card><p className="text-sm text-ink/60">Average</p><p className="mt-2 text-3xl">{r.stats.average === null ? "—" : `${r.stats.average}%`}</p></Card>
            <Card><p className="text-sm text-ink/60">Highest</p><p className="mt-2 text-3xl">{r.stats.highest === null ? "—" : `${r.stats.highest}%`}</p></Card>
            <Card tone="dashed"><p className="text-sm text-ink/60">Lowest</p><p className="mt-2 text-3xl">{r.stats.lowest === null ? "—" : `${r.stats.lowest}%`}</p></Card>
          </div>
          <Table head={["Student", "Score", "Percent", "Attempts", "Submitted"]}>
            {r.rows.map((x) => (
              <tr key={x.studentId}>
                <td><div className="flex items-center gap-3"><Avatar name={x.name} size={32} />{x.name}</div></td>
                <td>{x.score === null ? <Badge tone="gray">Not taken</Badge> : `${x.score} / ${x.total}`}</td>
                <td>{x.pct === null ? "—" : <Badge tone={x.pct >= 50 ? "green" : "red"}>{x.pct}%</Badge>}</td>
                <td>{x.attempts}</td>
                <td className="text-xs text-muted">{x.submittedAt ? fmtDateTime(x.submittedAt) : "—"}</td>
              </tr>
            ))}
          </Table>
          <div>
            <h2 className="mb-3 text-xl font-medium">Question analysis</h2>
            {r.stats.submitted === 0 ? <Card><Empty icon="fa-chart-simple" title="No submissions yet" hint="Per-question results appear after the first student submits." /></Card> : (
              <div className="space-y-2">
                {r.analysis.map((a) => (
                  <Card key={a.n} className="!p-4">
                    <div className="flex items-center gap-4"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-soft text-xs text-brand-dark">{a.n}</span>
                      <p className="min-w-0 flex-1 truncate text-sm">{a.text}</p>
                      <div className="hidden h-2 w-40 overflow-hidden rounded-full bg-black/10 sm:block"><div className="h-full rounded-full bg-brand" style={{ width: `${a.correctPct ?? 0}%` }} /></div>
                      <span className="w-14 text-right text-sm font-medium">{a.correctPct}%</span></div>
                  </Card>
                ))}
                <p className="text-xs text-muted">Percentage of students who answered each question correctly (best attempt).</p>
              </div>
            )}
          </div>
        </div>
      )}
    </Page>
  );
}
