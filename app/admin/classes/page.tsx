"use client";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { useM, useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Avatar, Badge, Button, Card, Confirm, Empty, Field, IconButton, Input, Modal, Select, Spinner } from "@/components/ui";

export default function ClassesPage() {
  const d = useQ(api.academics.adminOverview);
  const createClass = useM(api.academics.createClass);
  const updateClass = useM(api.academics.updateClass);
  const deleteClass = useM(api.academics.deleteClass);
  const createSubject = useM(api.academics.createSubject);
  const deleteSubject = useM(api.academics.deleteSubject);
  const assign = useM(api.academics.assignTeacher);
  const unassign = useM(api.academics.removeTeaching);
  const [classModal, setClassModal] = useState<"new" | { id: Id<"classes">; name: string; ft?: Id<"users"> } | null>(null);
  const [cName, setCName] = useState("");
  const [cTeacher, setCTeacher] = useState("");
  const [sName, setSName] = useState("");
  const [assignFor, setAssignFor] = useState<Id<"classes"> | null>(null);
  const [aSubject, setASubject] = useState("");
  const [aTeacher, setATeacher] = useState("");
  const [delClass, setDelClass] = useState<{ _id: Id<"classes">; name: string } | null>(null);
  const [delSubject, setDelSubject] = useState<{ _id: Id<"subjects">; name: string } | null>(null);
  const open = (m: typeof classModal) => { setClassModal(m); setCName(m && m !== "new" ? m.name : ""); setCTeacher(m && m !== "new" ? m.ft ?? "" : ""); };
  return (
    <Page title="Classes & subjects" sub="Create classes, add subjects and assign a teacher to each subject in each class."
      actions={<Button onClick={() => open("new")}><i className="fa-solid fa-plus" /> New class</Button>}>
      {!d ? <Spinner /> : (
        <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            {d.classes.length === 0 && <Card><Empty icon="fa-school" title="No classes yet" hint="Start by creating a class such as “JSS 1”, then add subjects and assign teachers." action={<Button onClick={() => open("new")}>Create a class</Button>} /></Card>}
            {d.classes.map((c) => (
              <Card key={c._id}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-sky text-ink/70"><i className="fa-solid fa-school" /></span>
                    <div><h3 className="text-lg font-medium">{c.name}</h3><p className="text-xs text-muted">{c.students} student{c.students === 1 ? "" : "s"} · Form teacher: {c.formTeacherName ?? "not set"}</p></div>
                  </div>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="soft" onClick={() => { setAssignFor(c._id); setASubject(""); setATeacher(""); }}><i className="fa-solid fa-user-plus" /> Assign teacher</Button>
                    <IconButton icon="fa-pen" label="Edit class" onClick={() => open({ id: c._id, name: c.name, ft: c.formTeacherId })} />
                    <IconButton icon="fa-trash" label="Delete class" className="hover:!bg-red-100 hover:text-red-600" onClick={() => setDelClass({ _id: c._id, name: c.name })} />
                  </div>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {c.teaching.length === 0 && <p className="col-span-full rounded-xl bg-page px-4 py-3 text-sm text-muted">No subjects or teachers assigned to this class yet.</p>}
                  {c.teaching.map((t) => (
                    <div key={t._id} className="flex items-center gap-3 rounded-xl bg-page px-3 py-2.5">
                      <Avatar name={t.teacherName} size={32} />
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{t.subjectName}</p><p className="truncate text-xs text-muted">{t.teacherName}</p></div>
                      <button aria-label="Remove" onClick={async () => { await unassign.run({ id: t._id }, "Removed."); }} className="text-xs text-muted hover:text-red-600"><i className="fa-solid fa-xmark" /></button>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
          <div>
            <Card>
              <h3 className="mb-3 text-base font-medium">Subjects</h3>
              <form className="mb-4 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (await createSubject.run({ name: sName }, "Subject added.")) setSName(""); }}>
                <Input value={sName} onChange={(e) => setSName(e.target.value)} placeholder="e.g. Mathematics" /><Button type="submit">Add</Button>
              </form>
              <div className="flex flex-wrap gap-2">
                {d.subjects.length === 0 && <p className="text-sm text-muted">No subjects yet.</p>}
                {d.subjects.map((s) => (
                  <span key={s._id} className="group inline-flex items-center gap-2 rounded-full bg-page py-1.5 pl-3.5 pr-2 text-sm">{s.name}<button aria-label={`Delete ${s.name}`} onClick={() => setDelSubject({ _id: s._id, name: s.name })} className="grid h-5 w-5 place-items-center rounded-full text-[10px] text-muted hover:bg-red-100 hover:text-red-600"><i className="fa-solid fa-xmark" /></button></span>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
      <Modal open={!!classModal} onClose={() => setClassModal(null)} title={classModal === "new" ? "New class" : "Edit class"} footer={<><Button variant="outline" onClick={() => setClassModal(null)}>Cancel</Button><Button onClick={async () => {
        const ft = cTeacher ? (cTeacher as Id<"users">) : undefined;
        const ok = classModal === "new" ? await createClass.run({ name: cName, formTeacherId: ft }, "Class created.") : classModal && (await updateClass.run({ id: classModal.id, name: cName, formTeacherId: ft }, "Class updated."));
        if (ok) setClassModal(null);
      }}>Save</Button></>}>
        <div className="space-y-4">
          <Field label="Class name"><Input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="e.g. JSS 1A" autoFocus /></Field>
          <Field label="Form teacher (optional)"><Select value={cTeacher} onChange={(e) => setCTeacher(e.target.value)}><option value="">None</option>{d?.teachers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}</Select></Field>
        </div>
      </Modal>
      <Modal open={!!assignFor} onClose={() => setAssignFor(null)} title="Assign a teacher" footer={<><Button variant="outline" onClick={() => setAssignFor(null)}>Cancel</Button><Button onClick={async () => { if (assignFor && aSubject && aTeacher && (await assign.run({ classId: assignFor, subjectId: aSubject as Id<"subjects">, teacherId: aTeacher as Id<"users"> }, "Teacher assigned."))) setAssignFor(null); }}>Assign</Button></>}>
        <div className="space-y-4">
          <p className="text-sm text-muted">The teacher will see this class, its students, and can set assignments, CBTs and attendance for the subject. Choosing a subject that already has a teacher replaces them.</p>
          <Field label="Subject"><Select value={aSubject} onChange={(e) => setASubject(e.target.value)}><option value="">Choose a subject…</option>{d?.subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</Select></Field>
          <Field label="Teacher"><Select value={aTeacher} onChange={(e) => setATeacher(e.target.value)}><option value="">Choose a teacher…</option>{d?.teachers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}</Select></Field>
          {d && (d.subjects.length === 0 || d.teachers.length === 0) && <p className="rounded-xl bg-sand px-4 py-3 text-xs text-amber-900">{d.subjects.length === 0 ? "Add at least one subject first. " : ""}{d.teachers.length === 0 ? "Add a teacher account under Users first." : ""}</p>}
        </div>
      </Modal>
      <Confirm open={!!delClass} title={`Delete ${delClass?.name}?`} body="The class, its timetable and teacher assignments are removed. This is only possible when the class has no students, assignments or tests." onClose={() => setDelClass(null)} onConfirm={async () => { if (delClass && (await deleteClass.run({ id: delClass._id }, "Class deleted."))) setDelClass(null); }} />
      <Confirm open={!!delSubject} title={`Delete ${delSubject?.name}?`} body="This is only possible when the subject is not assigned to any class." onClose={() => setDelSubject(null)} onConfirm={async () => { if (delSubject && (await deleteSubject.run({ id: delSubject._id }, "Subject deleted."))) setDelSubject(null); }} />
    </Page>
  );
}
