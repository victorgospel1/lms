"use client";
import { useParams } from "next/navigation";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { CbtForm } from "@/components/CbtForm";
import { Spinner } from "@/components/ui";

export default function EditCbt() {
  const { id } = useParams<{ id: string }>();
  const c = useQ(api.cbt.getForEdit, { id: id as Id<"cbts"> });
  return (
    <Page title="Edit test" sub={c?.title}>
      {!c ? <Spinner /> : <CbtForm key={c._id} id={c._id} locked={c.locked} initial={{ classId: c.classId, subjectId: c.subjectId, kind: c.kind, title: c.title, instructions: c.instructions, durationMins: c.durationMins, startAt: c.startAt, endAt: c.endAt, maxAttempts: c.maxAttempts, shuffle: c.shuffle, showResults: c.showResults, published: c.published, questions: c.questions.map((q) => ({ ...q })) }} />}
    </Page>
  );
}
