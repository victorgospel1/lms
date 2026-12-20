import { v } from "convex/values";
import { query } from "./_generated/server";
import { attendanceFor, studentReport } from "./calc";
import { canViewStudent, fail, gradeLetter, requireUser, round1, studentsOfClass, teacherClassIds } from "./lib";

export const student = query({
  args: { token: v.string(), studentId: v.optional(v.id("users")) },
  handler: async (ctx, a) => {
    const viewer = await requireUser(ctx, a.token);
    const id = a.studentId ?? (viewer.role === "student" ? viewer._id : undefined);
    if (!id) return fail("Choose a student.");
    const stu = await ctx.db.get(id);
    if (!stu || stu.role !== "student") return fail("Student not found.");
    if (!(await canViewStudent(ctx, viewer, stu))) return fail("You cannot view this report.");
    return await studentReport(ctx, stu);
  },
});

export const classReport = query({
  args: { token: v.string(), classId: v.id("classes") },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["admin", "teacher"]);
    if (u.role === "teacher" && !(await teacherClassIds(ctx, u._id)).includes(a.classId)) return fail("You do not teach this class.");
    const cls = await ctx.db.get(a.classId);
    if (!cls) return fail("Class not found.");
    const students = await studentsOfClass(ctx, a.classId);
    const reports: Awaited<ReturnType<typeof studentReport>>[] = [];
    for (const s of students) reports.push(await studentReport(ctx, s));
    const ranked = reports
      .map((r) => ({ studentId: r.student._id, name: r.student.name, username: r.student.username, overall: r.overall, grade: r.grade, attendance: r.attendance.rate }))
      .sort((x, y) => (y.overall ?? -1) - (x.overall ?? -1))
      .map((r, i) => ({ ...r, position: r.overall === null ? null : i + 1 }));
    const subjectNames = [...new Set(reports.flatMap((r) => r.subjects.map((s) => s.name)))].sort();
    const subjectAverages = subjectNames.map((name) => {
      const vals = reports.flatMap((r) => r.subjects.filter((s) => s.name === name && s.overall !== null).map((s) => s.overall as number));
      const avg = vals.length ? round1(vals.reduce((x, y) => x + y, 0) / vals.length) : null;
      return { name, average: avg, ...(avg !== null ? gradeLetter(avg) : { grade: "—", remark: "" }) };
    });
    const overalls = ranked.filter((r) => r.overall !== null).map((r) => r.overall as number);
    return {
      className: cls.name, students: ranked, subjectAverages,
      average: overalls.length ? round1(overalls.reduce((x, y) => x + y, 0) / overalls.length) : null,
      passRate: overalls.length ? round1((overalls.filter((x) => x >= 40).length / overalls.length) * 100) : null,
    };
  },
});

/** Admin: school-wide figures and teacher activity. */
export const overview = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireUser(ctx, token, ["admin"]);
    const users = await ctx.db.query("users").collect();
    const classes = await ctx.db.query("classes").collect();
    const assignments = await ctx.db.query("assignments").collect();
    const cbts = await ctx.db.query("cbts").collect();
    const submissions = await ctx.db.query("submissions").collect();
    const attempts = (await ctx.db.query("attempts").collect()).filter((x) => x.submittedAt);
    const classRows = [];
    for (const c of classes) {
      const students = await studentsOfClass(ctx, c._id);
      const reports: Awaited<ReturnType<typeof studentReport>>[] = [];
      for (const s of students) reports.push(await studentReport(ctx, s));
      const overalls = reports.filter((r) => r.overall !== null).map((r) => r.overall as number);
      const rates = reports.filter((r) => r.attendance.rate !== null).map((r) => r.attendance.rate as number);
      classRows.push({
        name: c.name, students: students.length,
        average: overalls.length ? round1(overalls.reduce((x, y) => x + y, 0) / overalls.length) : null,
        attendance: rates.length ? round1(rates.reduce((x, y) => x + y, 0) / rates.length) : null,
      });
    }
    classRows.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const teachers = users.filter((u) => u.role === "teacher").map((t) => {
      const as = assignments.filter((x) => x.teacherId === t._id);
      const asIds = new Set(as.map((x) => x._id));
      const tests = cbts.filter((x) => x.teacherId === t._id);
      const testIds = new Set(tests.map((x) => x._id));
      return {
        name: t.name, active: t.active, assignments: as.length, tests: tests.length,
        graded: submissions.filter((s) => asIds.has(s.assignmentId) && s.score !== undefined).length,
        pendingGrading: submissions.filter((s) => asIds.has(s.assignmentId) && s.score === undefined).length,
        testAttempts: attempts.filter((x) => testIds.has(x.cbtId)).length,
      };
    }).sort((a, b) => a.name.localeCompare(b.name));
    return { classes: classRows, teachers };
  },
});

export const attendanceOf = query({
  args: { token: v.string(), studentId: v.id("users") },
  handler: async (ctx, a) => {
    const viewer = await requireUser(ctx, a.token);
    const stu = await ctx.db.get(a.studentId);
    if (!stu || !(await canViewStudent(ctx, viewer, stu))) return fail("You cannot view this record.");
    const days = stu.classId ? await ctx.db.query("attendance").withIndex("by_class", (q) => q.eq("classId", stu.classId!)).collect() : [];
    const log = days
      .flatMap((d) => {
        const r = d.records.find((x) => x.studentId === stu._id);
        return r ? [{ date: d.date, status: r.status }] : [];
      })
      .sort((x, y) => y.date.localeCompare(x.date));
    return { summary: await attendanceFor(ctx, stu), log: log.slice(0, 60) };
  },
});
