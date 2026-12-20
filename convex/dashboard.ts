import { v } from "convex/values";
import { query } from "./_generated/server";
import { attendanceFor, studentAssignmentScores, studentCbtScores, studentReport, weeklyTrend } from "./calc";
import type { ScoreItem } from "./calc";
import { requireUser, round1, studentsOfClass, teacherClassIds } from "./lib";

const DAY = 86_400_000;

export const admin = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireUser(ctx, token, ["admin"]);
    const users = await ctx.db.query("users").collect();
    const classes = await ctx.db.query("classes").collect();
    const now = Date.now();
    const cbts = await ctx.db.query("cbts").collect();
    const assignments = await ctx.db.query("assignments").collect();
    const asById = new Map(assignments.map((x) => [x._id, x]));
    const cbtById = new Map(cbts.map((x) => [x._id, x]));
    const items: ScoreItem[] = [];
    for (const s of (await ctx.db.query("submissions").order("desc").take(500)).filter((s) => s.score !== undefined)) {
      const as = asById.get(s.assignmentId);
      if (as) items.push({ kind: "assignment", at: s.gradedAt ?? s.submittedAt, pct: (s.score! / as.maxScore) * 100 });
    }
    for (const t of (await ctx.db.query("attempts").order("desc").take(500)).filter((x) => x.submittedAt)) {
      const c = cbtById.get(t.cbtId);
      if (c) items.push({ kind: c.kind === "exam" ? "exam" : "cbt", at: t.submittedAt!, pct: ((t.score ?? 0) / (t.total || 1)) * 100 });
    }
    const classCards = classes
      .map((c) => ({ _id: c._id, name: c.name, students: users.filter((u) => u.role === "student" && u.classId === c._id && u.active).length, subjects: 0 }))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    for (const c of classCards) c.subjects = (await ctx.db.query("teaching").withIndex("by_class", (q) => q.eq("classId", c._id)).collect()).length;
    const today = new Date().toISOString().slice(0, 10);
    const todays = (await ctx.db.query("attendance").collect()).filter((d) => d.date === today);
    const marked = todays.flatMap((d) => d.records);
    return {
      counts: {
        students: users.filter((u) => u.role === "student" && u.active).length,
        teachers: users.filter((u) => u.role === "teacher" && u.active).length,
        parents: users.filter((u) => u.role === "parent" && u.active).length,
        classes: classes.length,
        openTests: cbts.filter((c) => c.published && c.startAt <= now && c.endAt >= now).length,
        openAssignments: assignments.filter((a) => a.dueDate >= now).length,
      },
      attendanceToday: marked.length ? round1((marked.filter((r) => r.status === "present" || r.status === "late").length / marked.length) * 100) : null,
      trend: weeklyTrend(items),
      recentUsers: users.sort((a, b) => b.createdAt - a.createdAt).slice(0, 5).map((u) => ({ _id: u._id, name: u.name, role: u.role, username: u.username, email: u.email, active: u.active, createdAt: u.createdAt })),
      classCards,
    };
  },
});

export const teacher = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token, ["teacher"]);
    const now = Date.now();
    const classIds = await teacherClassIds(ctx, u._id);
    const students = new Set<string>();
    const cards = [];
    for (const id of classIds) {
      const c = await ctx.db.get(id);
      const st = await studentsOfClass(ctx, id);
      st.forEach((s) => students.add(s._id));
      const rows = (await ctx.db.query("teaching").withIndex("by_class", (q) => q.eq("classId", id)).collect()).filter((r) => r.teacherId === u._id);
      const names = [];
      for (const r of rows) names.push((await ctx.db.get(r.subjectId))?.name ?? "");
      if (c) cards.push({ _id: id, name: c.name, students: st.length, subjects: names.filter(Boolean).join(", ") || "Form teacher" });
    }
    const myAs = await ctx.db.query("assignments").withIndex("by_teacher", (q) => q.eq("teacherId", u._id)).collect();
    const myTests = await ctx.db.query("cbts").withIndex("by_teacher", (q) => q.eq("teacherId", u._id)).collect();
    const items: ScoreItem[] = [];
    const needReview = [];
    let pending = 0;
    for (const as of myAs) {
      const subs = await ctx.db.query("submissions").withIndex("by_assignment", (q) => q.eq("assignmentId", as._id)).collect();
      for (const s of subs) {
        if (s.score !== undefined) items.push({ kind: "assignment", at: s.gradedAt ?? s.submittedAt, pct: (s.score / as.maxScore) * 100 });
        else {
          pending++;
          if (needReview.length < 5) needReview.push({ submissionId: s._id, assignmentId: as._id, title: as.title, studentName: (await ctx.db.get(s.studentId))?.name ?? "?", submittedAt: s.submittedAt });
        }
      }
    }
    for (const t of myTests) {
      for (const x of (await ctx.db.query("attempts").withIndex("by_cbt", (q) => q.eq("cbtId", t._id)).collect()).filter((x) => x.submittedAt))
        items.push({ kind: t.kind === "exam" ? "exam" : "cbt", at: x.submittedAt!, pct: ((x.score ?? 0) / (x.total || 1)) * 100 });
    }
    return {
      counts: {
        students: students.size, classes: classIds.length, pendingGrading: pending,
        openTests: myTests.filter((t) => t.published && t.startAt <= now && t.endAt >= now).length,
        openAssignments: myAs.filter((a) => a.dueDate >= now).length,
      },
      trend: weeklyTrend(items), needReview, classCards: cards.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
    };
  },
});

export const student = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token, ["student"]);
    const report = await studentReport(ctx, u);
    const now = Date.now();
    const upcoming: { kind: "assignment" | "cbt" | "exam"; id: string; title: string; subject: string; at: number }[] = [];
    const items: ScoreItem[] = [];
    if (u.classId) {
      for (const as of await ctx.db.query("assignments").withIndex("by_class", (q) => q.eq("classId", u.classId!)).collect()) {
        const sub = await ctx.db.query("submissions").withIndex("by_assignment_student", (q) => q.eq("assignmentId", as._id).eq("studentId", u._id)).unique();
        if (!sub && as.dueDate >= now) upcoming.push({ kind: "assignment", id: as._id, title: as.title, subject: (await ctx.db.get(as.subjectId))?.name ?? "", at: as.dueDate });
      }
      for (const c of (await ctx.db.query("cbts").withIndex("by_class", (q) => q.eq("classId", u.classId!)).collect()).filter((c) => c.published && c.endAt >= now)) {
        const done = await ctx.db.query("attempts").withIndex("by_cbt_student", (q) => q.eq("cbtId", c._id).eq("studentId", u._id)).collect();
        if (done.filter((d) => d.submittedAt).length < c.maxAttempts) upcoming.push({ kind: c.kind, id: c._id, title: c.title, subject: (await ctx.db.get(c.subjectId))?.name ?? "", at: c.startAt > now ? c.startAt : c.endAt });
      }
    }
    for (const x of await studentAssignmentScores(ctx, u._id)) items.push({ kind: "assignment", at: x.at, pct: x.pct });
    for (const x of await studentCbtScores(ctx, u._id)) items.push({ kind: x.cbt.kind === "exam" ? "exam" : "cbt", at: x.at, pct: x.pct });
    upcoming.sort((a, b) => a.at - b.at);
    return {
      overall: report.overall, grade: report.grade, attendance: report.attendance, className: report.className,
      dueThisWeek: upcoming.filter((x) => x.at <= now + 7 * DAY).length, upcoming: upcoming.slice(0, 5), trend: weeklyTrend(items),
      subjects: report.subjects.map((s) => ({ subjectId: s.subjectId, name: s.name, teacherName: s.teacherName, overall: s.overall, grade: s.grade })),
    };
  },
});

export const parent = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token, ["parent"]);
    const children = [];
    const items: ScoreItem[] = [];
    for (const id of u.childIds ?? []) {
      const c = await ctx.db.get(id);
      if (!c) continue;
      const r = await studentReport(ctx, c);
      children.push({ _id: c._id, name: c.name, className: r.className, overall: r.overall, grade: r.grade, remark: r.remark, attendance: r.attendance.rate, subjects: r.subjects.length });
      for (const x of await studentAssignmentScores(ctx, c._id)) items.push({ kind: "assignment", at: x.at, pct: x.pct });
      for (const x of await studentCbtScores(ctx, c._id)) items.push({ kind: x.cbt.kind === "exam" ? "exam" : "cbt", at: x.at, pct: x.pct });
    }
    return { children, trend: weeklyTrend(items) };
  },
});

/** Guard used by pages that need the attendance of a specific child. */
export const childOptions = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token, ["parent"]);
    const out = [];
    for (const id of u.childIds ?? []) {
      const c = await ctx.db.get(id);
      if (c) out.push({ _id: c._id, name: c.name });
    }
    return out;
  },
});
