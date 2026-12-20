"use client";
import Link from "next/link";
import { api } from "../../../convex/_generated/api";
import { useQ } from "@/lib/hooks";
import { Page } from "@/components/Shell";
import { Avatar, Badge, Button, Card, Empty, Spinner, Table } from "@/components/ui";

export default function TeacherClasses() {
  const classes = useQ(api.academics.myClasses);
  return (
    <Page title="My classes" sub="The classes you teach and the students in each.">
      {!classes ? <Spinner /> : classes.length === 0 ? <Card><Empty icon="fa-people-group" title="No classes assigned yet" hint="The administrator assigns you to a subject in a class. It will appear here straight away." /></Card> : (
        <div className="space-y-8">
          {classes.map((c) => (
            <section key={c._id}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div><h2 className="text-xl font-medium">{c.name} <span className="ml-2 text-base font-normal text-muted">{c.students.length} student{c.students.length === 1 ? "" : "s"}</span></h2>
                  <div className="mt-1 flex flex-wrap gap-1.5">{c.subjects.map((s) => <Badge key={s} tone="blue">{s}</Badge>)}{c.isFormTeacher && <Badge tone="green">Form teacher</Badge>}</div></div>
                <div className="flex gap-2"><Link href="/teacher/attendance"><Button variant="outline" size="sm">Take attendance</Button></Link><Link href="/teacher/reports"><Button variant="soft" size="sm">Class report</Button></Link></div>
              </div>
              <Table head={["#", "Student", "Username"]} empty={c.students.length === 0 ? <Empty icon="fa-user-graduate" title="No students in this class yet" /> : null}>
                {c.students.map((s, i) => <tr key={s._id}><td className="w-12 text-muted">{i + 1}</td><td><div className="flex items-center gap-3"><Avatar name={s.name} size={32} />{s.name}</div></td><td className="font-mono text-xs">{s.username}</td></tr>)}
              </Table>
            </section>
          ))}
        </div>
      )}
    </Page>
  );
}
