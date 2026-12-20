"use client";
import { Page } from "@/components/Shell";
import { ReportCard } from "@/components/shared";

export default function StudentResults() {
  return <Page title="My results" sub="Your scores by subject, calculated from graded assignments, CBTs and exams."><ReportCard /></Page>;
}
