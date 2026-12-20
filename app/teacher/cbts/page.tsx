"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { fmtDateTime, useM, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Badge, Button, Card, Confirm, Empty, IconButton, Spinner, Table } from "@/components/ui";

export default function TeacherCbts() {
  const list = useQ(api.cbt.teacherList);
  const setPub = useM(api.cbt.setPublished);
  const remove = useM(api.cbt.remove);
  const [del, setDel] = useState<{ _id: Id<"cbts">; title: string } | null>(null);
  const now = Date.now();
  return (
    <Page title="CBT & exams" sub="Computer-based tests are marked automatically the moment a student submits." actions={<Link href="/teacher/cbts/new"><Button><i className="fa-solid fa-plus" /> New CBT / exam</Button></Link>}>
      {!list ? <Spinner /> : list.length === 0 ? (
        <Card><Empty icon="fa-laptop-code" title="No tests yet" hint="Build a test with multiple choice, true/false and short-answer questions, then publish it to a class." action={<Link href="/teacher/cbts/new"><Button>Create your first test</Button></Link>} /></Card>
      ) : (
        <Table head={["Test", "Class", "Window", "Questions", "Submitted", "Average", ""]}>
          {list.map((t) => (
            <tr key={t._id}>
              <td><p className="font-medium">{t.title}</p><p className="text-xs text-muted">{t.subjectName} · {t.durationMins} min · <Badge tone={t.kind === "exam" ? "red" : "blue"}>{t.kind === "exam" ? "Exam" : "CBT"}</Badge></p></td>
              <td>{t.className}</td>
              <td className="text-xs">{!t.published ? <Badge tone="gray">Draft</Badge> : now < t.startAt ? <Badge tone="yellow">Opens {fmtDateTime(t.startAt)}</Badge> : now > t.endAt ? <Badge tone="gray">Closed</Badge> : <Badge tone="green">Open until {fmtDateTime(t.endAt)}</Badge>}</td>
              <td>{t.questionCount}</td>
              <td>{t.submitted}/{t.totalStudents}</td>
              <td>{t.average === null ? "—" : `${t.average}%`}</td>
              <td><div className="flex justify-end gap-1.5">
                <Link href={`/teacher/cbts/${t._id}/results`}><Button size="sm" variant="soft">Results</Button></Link>
                <Link href={`/teacher/cbts/${t._id}/edit`}><IconButton icon="fa-pen" label="Edit" /></Link>
                <IconButton icon={t.published ? "fa-eye-slash" : "fa-eye"} label={t.published ? "Unpublish" : "Publish"} onClick={() => setPub.run({ id: t._id, published: !t.published }, t.published ? "Unpublished." : "Published to the class.")} />
                <IconButton icon="fa-trash" label="Delete" className="hover:!bg-red-100 hover:text-red-600" onClick={() => setDel({ _id: t._id, title: t.title })} />
              </div></td>
            </tr>
          ))}
        </Table>
      )}
      <Confirm open={!!del} title={`Delete “${del?.title}”?`} body="The test and every student's attempt and score will be removed." onClose={() => setDel(null)} onConfirm={async () => { if (del && (await remove.run({ id: del._id }, "Test deleted."))) setDel(null); }} />
    </Page>
  );
}
