import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { fail, requireUser, teacherClassIds } from "./lib";

const toMin = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};

async function enrich(ctx: QueryCtx, classId: Id<"classes">) {
  const slots = await ctx.db.query("timetable").withIndex("by_class", (q) => q.eq("classId", classId)).collect();
  const out = [];
  for (const s of slots) {
    const subj = await ctx.db.get(s.subjectId);
    const teacher = s.teacherId ? await ctx.db.get(s.teacherId) : null;
    out.push({ _id: s._id, classId, day: s.day, start: s.start, end: s.end, room: s.room, subjectName: subj?.name ?? "?", teacherName: teacher?.name, teacherId: s.teacherId });
  }
  return out.sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
}

export const forClass = query({
  args: { token: v.string(), classId: v.id("classes") },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    return await enrich(ctx, a.classId);
  },
});

/** Timetable(s) relevant to the signed-in user. */
export const mine = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token, ["teacher", "student", "parent"]);
    const groups: { label: string; classId: Id<"classes">; className: string; slots: Awaited<ReturnType<typeof enrich>> }[] = [];
    if (u.role === "student" && u.classId) {
      const c = await ctx.db.get(u.classId);
      if (c) groups.push({ label: c.name, classId: c._id, className: c.name, slots: await enrich(ctx, c._id) });
    } else if (u.role === "parent") {
      for (const id of u.childIds ?? []) {
        const child = await ctx.db.get(id);
        const c = child?.classId ? await ctx.db.get(child.classId) : null;
        if (child && c) groups.push({ label: `${child.name} (${c.name})`, classId: c._id, className: c.name, slots: await enrich(ctx, c._id) });
      }
    } else if (u.role === "teacher") {
      for (const cid of await teacherClassIds(ctx, u._id)) {
        const c = await ctx.db.get(cid);
        if (!c) continue;
        const slots = (await enrich(ctx, cid)).filter((s) => s.teacherId === u._id);
        groups.push({ label: c.name, classId: cid, className: c.name, slots });
      }
    }
    return groups;
  },
});

export const addSlot = mutation({
  args: {
    token: v.string(), classId: v.id("classes"), day: v.number(), start: v.string(), end: v.string(),
    subjectId: v.id("subjects"), teacherId: v.optional(v.id("users")), room: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    if (!/^\d{2}:\d{2}$/.test(a.start) || !/^\d{2}:\d{2}$/.test(a.end)) return fail("Enter valid start and end times.");
    if (toMin(a.end) <= toMin(a.start)) return fail("End time must be after the start time.");
    const existing = await ctx.db.query("timetable").withIndex("by_class", (q) => q.eq("classId", a.classId)).collect();
    if (existing.some((s) => s.day === a.day && toMin(a.start) < toMin(s.end) && toMin(a.end) > toMin(s.start))) return fail("That time overlaps another period for this class.");
    return await ctx.db.insert("timetable", {
      classId: a.classId, day: a.day, start: a.start, end: a.end, subjectId: a.subjectId, teacherId: a.teacherId, room: a.room?.trim() || undefined,
    });
  },
});

export const removeSlot = mutation({
  args: { token: v.string(), id: v.id("timetable") },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    await ctx.db.delete(a.id);
    return true;
  },
});
