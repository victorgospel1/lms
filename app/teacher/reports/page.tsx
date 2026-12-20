"use client";
import { useState } from "react";
import { Page } from "@/components/Shell";
import { ClassReportView, ClassSelect } from "@/components/reports";

export default function TeacherReports() {
  const [classId, setClassId] = useState("");
  const sel = ClassSelect({ value: classId, onChange: setClassId });
  return <Page title="Class reports" sub="Rankings, subject averages and report cards for your classes." actions={sel.node}><ClassReportView classId={sel.cid} /></Page>;
}
