import type { QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { gradeLetter, round1 } from "./lib";

export type ScoreItem = { kind: "assignment" | "cbt" | "exam"; at: number; pct: number };

const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

/** Best submitted attempt per test, as a percentage. */
export async function studentCbtScores(ctx: QueryCtx, studentId: Id<"users">) {
  const attempts = (await ctx.db.query("attempts").withIndex("by_student", (q) => q.eq("studentId", studentId)).collect()).filter((a) => a.submittedAt);
  const best = new Map<string, Doc<"attempts">>();
  for (const a of attempts) {
    const cur = best.get(a.cbtId);
    if (!cur || (a.score ?? 0) / (a.total || 1) > (cur.score ?? 0) / (cur.total || 1)) best.set(a.cbtId, a);
  }
  const out: { cbt: Doc<"cbts">; pct: number; at: number }[] = [];
  for (const a of best.values()) {
    const cbt = await ctx.db.get(a.cbtId);
    if (cbt) out.push({ cbt, pct: ((a.score ?? 0) / (a.total || 1)) * 100, at: a.submittedAt! });
  }
  return out;
}

export async function studentAssignmentScores(ctx: QueryCtx, studentId: Id<"users">) {
  const subs = (await ctx.db.query("submissions").withIndex("by_student", (q) => q.eq("studentId", studentId)).collect()).filter((s) => s.score !== undefined);
  const out: { assignment: Doc<"assignments">; pct: number; at: number }[] = [];
  for (const s of subs) {
    const as = await ctx.db.get(s.assignmentId);
    if (as) out.push({ assignment: as, pct: (s.score! / as.maxScore) * 100, at: s.gradedAt ?? s.submittedAt });
  }
  return out;
}

export async function attendanceFor(ctx: QueryCtx, student: Doc<"users">) {
  const c = { present: 0, absent: 0, late: 0, excused: 0 };
  if (student.classId) {
    const days = await ctx.db.query("attendance").withIndex("by_class", (q) => q.eq("classId", student.classId!)).collect();
    for (const d of days) {
      const r = d.records.find((x) => x.studentId === student._id);
      if (r) c[r.status]++;
    }
  }
  const total = c.present + c.absent + c.late + c.excused;
  return { ...c, total, rate: total ? round1(((c.present + c.late) / total) * 100) : null };
}

/**
 * Subject score = continuous assessment (assignments + CBTs averaged) and, where an exam
 * exists, 40% CA + 60% exam.
 */
export async function studentReport(ctx: QueryCtx, student: Doc<"users">) {
  const cls = student.classId ? await ctx.db.get(student.classId) : null;
  const teaching = student.classId ? await ctx.db.query("teaching").withIndex("by_class", (q) => q.eq("classId", student.classId!)).collect() : [];
  const asg = await studentAssignmentScores(ctx, student._id);
  const cbs = await studentCbtScores(ctx, student._id);
  const subjects = [];
  for (const t of teaching) {
    const subj = await ctx.db.get(t.subjectId);
    const teacher = await ctx.db.get(t.teacherId);
    if (!subj) continue;
    const a = asg.filter((x) => x.assignment.subjectId === t.subjectId).map((x) => x.pct);
    const c = cbs.filter((x) => x.cbt.subjectId === t.subjectId && x.cbt.kind === "cbt").map((x) => x.pct);
    const e = cbs.filter((x) => x.cbt.subjectId === t.subjectId && x.cbt.kind === "exam").map((x) => x.pct);
    const ca = avg([...a, ...c]);
    const exam = avg(e);
    const overall = exam !== null ? (ca !== null ? ca * 0.4 + exam * 0.6 : exam) : ca;
    subjects.push({
      subjectId: t.subjectId, name: subj.name, teacherName: teacher?.name ?? "Unassigned",
      assignmentAvg: a.length ? round1(avg(a)!) : null, cbtAvg: c.length ? round1(avg(c)!) : null, examAvg: exam !== null ? round1(exam) : null,
      assessments: a.length + c.length + e.length, overall: overall !== null ? round1(overall) : null,
      ...(overall !== null ? gradeLetter(overall) : { grade: "—", remark: "No scores yet" }),
    });
  }
  subjects.sort((x, y) => x.name.localeCompare(y.name));
  const scored = subjects.filter((s) => s.overall !== null).map((s) => s.overall as number);
  const overall = scored.length ? round1(avg(scored)!) : null;
  return {
    student: { _id: student._id, name: student.name, username: student.username },
    className: cls?.name ?? "No class", subjects, overall,
    ...(overall !== null ? gradeLetter(overall) : { grade: "—", remark: "No scores yet" }),
    attendance: await attendanceFor(ctx, student),
  };
}

/** Weekly averages (last 8 weeks) for a chart. Missing weeks carry the previous value forward. */
export function weeklyTrend(items: ScoreItem[], weeks = 8) {
  const DAY = 86_400_000;
  const now = Date.now();
  const labels: string[] = [];
  const buckets: { a: number[]; c: number[] }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = now - (i + 1) * 7 * DAY;
    labels.push(new Date(start + 7 * DAY).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" }));
    buckets.push({ a: [], c: [] });
  }
  for (const it of items) {
    const idx = weeks - 1 - Math.floor((now - it.at) / (7 * DAY));
    if (idx < 0 || idx >= weeks) continue;
    (it.kind === "assignment" ? buckets[idx].a : buckets[idx].c).push(it.pct);
  }
  const fill = (key: "a" | "c") => {
    const raw = buckets.map((b) => (b[key].length ? round1(avg(b[key])!) : null));
    const first = raw.find((x) => x !== null) ?? 0;
    let prev: number = first;
    return raw.map((x) => (x === null ? prev : (prev = x)));
  };
  return { labels, series: [{ name: "Assignments", data: fill("a") }, { name: "CBTs & exams", data: fill("c") }] };
}
