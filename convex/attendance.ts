import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { fail, requireUser, round1, studentsOfClass, teacherClassIds } from "./lib";

const status = v.union(v.literal("present"), v.literal("absent"), v.literal("late"), v.literal("excused"));

async function assertClassAccess(ctx: QueryCtx, u: Doc<"users">, classId: Id<"classes">) {
  if (u.role === "admin") return;
  if (!(await teacherClassIds(ctx, u._id)).includes(classId)) fail("You do not teach this class.");
}

export const roster = query({
  args: { token: v.string(), classId: v.id("classes"), date: v.string() },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["teacher", "admin"]);
    await assertClassAccess(ctx, u, a.classId);
    const students = await studentsOfClass(ctx, a.classId);
    const rec = await ctx.db.query("attendance").withIndex("by_class_date", (q) => q.eq("classId", a.classId).eq("date", a.date)).unique();
    const map = new Map((rec?.records ?? []).map((r) => [r.studentId, r.status]));
    return { taken: !!rec, students: students.map((s) => ({ studentId: s._id, name: s.name, username: s.username, status: map.get(s._id) ?? null })) };
  },
});

export const save = mutation({
  args: { token: v.string(), classId: v.id("classes"), date: v.string(), records: v.array(v.object({ studentId: v.id("users"), status })) },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["teacher", "admin"]);
    await assertClassAccess(ctx, u, a.classId);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date)) return fail("Choose a valid date.");
    const students = new Set((await studentsOfClass(ctx, a.classId)).map((s) => s._id));
    const records = a.records.filter((r) => students.has(r.studentId));
    const existing = await ctx.db.query("attendance").withIndex("by_class_date", (q) => q.eq("classId", a.classId).eq("date", a.date)).unique();
    if (existing) await ctx.db.patch(existing._id, { records, takenBy: u._id });
    else await ctx.db.insert("attendance", { classId: a.classId, date: a.date, records, takenBy: u._id });
    return true;
  },
});

export const classSummary = query({
  args: { token: v.string(), classId: v.id("classes") },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["teacher", "admin"]);
    await assertClassAccess(ctx, u, a.classId);
    const days = await ctx.db.query("attendance").withIndex("by_class", (q) => q.eq("classId", a.classId)).collect();
    const students = await studentsOfClass(ctx, a.classId);
    const rows = students.map((s) => {
      const c = { present: 0, absent: 0, late: 0, excused: 0 };
      for (const d of days) {
        const r = d.records.find((x) => x.studentId === s._id);
        if (r) c[r.status]++;
      }
      const total = c.present + c.absent + c.late + c.excused;
      return { studentId: s._id, name: s.name, ...c, total, rate: total ? round1(((c.present + c.late) / total) * 100) : null };
    });
    return { days: days.length, rows };
  },
});
