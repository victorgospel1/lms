"use client";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { useM, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { DAYS, WeekGrid } from "@/components/shared";
import { Button, Card, Empty, Field, Input, Modal, Select, Spinner } from "@/components/ui";

export default function AdminTimetable() {
  const classes = useQ(api.academics.classOptions);
  const subjects = useQ(api.academics.subjectOptions);
  const ov = useQ(api.academics.adminOverview);
  const [classId, setClassId] = useState("");
  const cid = classId || classes?.[0]?._id || "";
  const slots = useQ(api.timetable.forClass, cid ? { classId: cid as Id<"classes"> } : "skip");
  const add = useM(api.timetable.addSlot);
  const remove = useM(api.timetable.removeSlot);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ day: "1", start: "08:00", end: "09:00", subjectId: "", teacherId: "", room: "" });
  const teachersForClass = ov?.classes.find((c) => c._id === cid)?.teaching ?? [];
  return (
    <Page title="Timetable" sub="Build the weekly schedule for each class." actions={<>
      <Select value={cid} onChange={(e) => setClassId(e.target.value)} className="!w-44">{(classes ?? []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</Select>
      <Button disabled={!cid} onClick={() => setOpen(true)}><i className="fa-solid fa-plus" /> Add period</Button></>}>
      {!classes ? <Spinner /> : classes.length === 0 ? <Card><Empty icon="fa-school" title="Create a class first" hint="Timetables are built per class." /></Card> : !slots ? <Spinner /> : slots.length === 0 ? (
        <Card><Empty icon="fa-calendar-days" title="No periods for this class yet" action={<Button onClick={() => setOpen(true)}>Add the first period</Button>} /></Card>
      ) : <WeekGrid slots={slots} onRemove={(id) => remove.run({ id: id as Id<"timetable"> }, "Period removed.")} />}
      <Modal open={open} onClose={() => setOpen(false)} title="Add a period" footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={async () => {
        if (!f.subjectId) return;
        const t = f.teacherId || teachersForClass.find((x) => x.subjectId === f.subjectId)?.teacherId;
        if (await add.run({ classId: cid as Id<"classes">, day: Number(f.day), start: f.start, end: f.end, subjectId: f.subjectId as Id<"subjects">, teacherId: t as Id<"users"> | undefined, room: f.room }, "Period added.")) setOpen(false);
      }}>Add</Button></>}>
        <div className="space-y-4">
          <Field label="Day"><Select value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })}>{[1, 2, 3, 4, 5, 6, 7].map((d) => <option key={d} value={d}>{DAYS[d]}</option>)}</Select></Field>
          <div className="grid grid-cols-2 gap-4"><Field label="Starts"><Input type="time" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field><Field label="Ends"><Input type="time" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></Field></div>
          <Field label="Subject" hint="The teacher assigned to this subject in the class is used automatically."><Select value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value })}><option value="">Choose a subject…</option>{(subjects ?? []).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</Select></Field>
          <Field label="Room (optional)"><Input value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} placeholder="e.g. Lab 2" /></Field>
        </div>
      </Modal>
    </Page>
  );
}
