import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { fail, requireUser, studentsOfClass, teacherClassIds } from "./lib";

/** Classes visible in selectors. Teachers see only classes they teach; admin sees all. */
export const classOptions = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token);
    const all = await ctx.db.query("classes").collect();
    let list = all;
    if (u.role === "teacher") {
      const ids = new Set(await teacherClassIds(ctx, u._id));
      list = all.filter((c) => ids.has(c._id));
    } else if (u.role === "student") list = all.filter((c) => c._id === u.classId);
    return list.map((c) => ({ _id: c._id, name: c.name })).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  },
});

export const subjectOptions = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireUser(ctx, token);
    return (await ctx.db.query("subjects").collect()).sort((a, b) => a.name.localeCompare(b.name));
  },
});

/** For a teacher: the (class, subject) pairs they teach — drives the assignment / CBT forms. */
export const myTeaching = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token, ["teacher"]);
    const rows = await ctx.db.query("teaching").withIndex("by_teacher", (q) => q.eq("teacherId", u._id)).collect();
    const out = [];
    for (const r of rows) {
      const c = await ctx.db.get(r.classId);
      const s = await ctx.db.get(r.subjectId);
      if (c && s) out.push({ classId: c._id, className: c.name, subjectId: s._id, subjectName: s.name });
    }
    return out.sort((a, b) => a.className.localeCompare(b.className, undefined, { numeric: true }) || a.subjectName.localeCompare(b.subjectName));
  },
});

export const adminOverview = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireUser(ctx, token, ["admin"]);
    const classes = await ctx.db.query("classes").collect();
    const subjects = await ctx.db.query("subjects").collect();
    const teaching = await ctx.db.query("teaching").collect();
    const users = await ctx.db.query("users").collect();
    const uname = new Map(users.map((u) => [u._id, u.name]));
    const sname = new Map(subjects.map((s) => [s._id, s.name]));
    return {
      classes: classes
        .map((c) => ({
          _id: c._id,
          name: c.name,
          formTeacherId: c.formTeacherId,
          formTeacherName: c.formTeacherId ? uname.get(c.formTeacherId) : undefined,
          students: users.filter((u) => u.role === "student" && u.classId === c._id && u.active).length,
          teaching: teaching
            .filter((t) => t.classId === c._id)
            .map((t) => ({ _id: t._id, subjectId: t.subjectId, subjectName: sname.get(t.subjectId) ?? "?", teacherId: t.teacherId, teacherName: uname.get(t.teacherId) ?? "?" })),
        }))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
      subjects: subjects.map((s) => ({ _id: s._id, name: s.name, code: s.code })).sort((a, b) => a.name.localeCompare(b.name)),
      teachers: users.filter((u) => u.role === "teacher" && u.active).map((u) => ({ _id: u._id, name: u.name })).sort((a, b) => a.name.localeCompare(b.name)),
    };
  },
});

export const createClass = mutation({
  args: { token: v.string(), name: v.string(), formTeacherId: v.optional(v.id("users")) },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    const name = a.name.trim();
    if (!name) return fail("Class name is required.");
    if ((await ctx.db.query("classes").collect()).some((c) => c.name.toLowerCase() === name.toLowerCase())) return fail("A class with that name already exists.");
    return await ctx.db.insert("classes", { name, formTeacherId: a.formTeacherId });
  },
});

export const updateClass = mutation({
  args: { token: v.string(), id: v.id("classes"), name: v.string(), formTeacherId: v.optional(v.id("users")) },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    if (!a.name.trim()) return fail("Class name is required.");
    await ctx.db.patch(a.id, { name: a.name.trim(), formTeacherId: a.formTeacherId });
    return true;
  },
});

export const deleteClass = mutation({
  args: { token: v.string(), id: v.id("classes") },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    if ((await studentsOfClass(ctx, a.id)).length) return fail("Move or remove the students in this class first.");
    if (await ctx.db.query("assignments").withIndex("by_class", (q) => q.eq("classId", a.id)).first()) return fail("This class has assignments. It cannot be deleted.");
    if (await ctx.db.query("cbts").withIndex("by_class", (q) => q.eq("classId", a.id)).first()) return fail("This class has CBTs. It cannot be deleted.");
    for (const t of await ctx.db.query("teaching").withIndex("by_class", (q) => q.eq("classId", a.id)).collect()) await ctx.db.delete(t._id);
    for (const t of await ctx.db.query("timetable").withIndex("by_class", (q) => q.eq("classId", a.id)).collect()) await ctx.db.delete(t._id);
    await ctx.db.delete(a.id);
    return true;
  },
});

export const createSubject = mutation({
  args: { token: v.string(), name: v.string(), code: v.optional(v.string()) },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    const name = a.name.trim();
    if (!name) return fail("Subject name is required.");
    if ((await ctx.db.query("subjects").collect()).some((s) => s.name.toLowerCase() === name.toLowerCase())) return fail("That subject already exists.");
    return await ctx.db.insert("subjects", { name, code: a.code?.trim() || undefined });
  },
});

export const deleteSubject = mutation({
  args: { token: v.string(), id: v.id("subjects") },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    if ((await ctx.db.query("teaching").collect()).some((t) => t.subjectId === a.id)) return fail("Remove this subject from all classes first.");
    await ctx.db.delete(a.id);
    return true;
  },
});

/** Assign a teacher to teach a subject in a class (replaces the previous teacher for that pair). */
export const assignTeacher = mutation({
  args: { token: v.string(), classId: v.id("classes"), subjectId: v.id("subjects"), teacherId: v.id("users") },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    const t = await ctx.db.get(a.teacherId);
    if (!t || t.role !== "teacher") return fail("Choose a valid teacher.");
    const existing = (await ctx.db.query("teaching").withIndex("by_class", (q) => q.eq("classId", a.classId)).collect()).find((r) => r.subjectId === a.subjectId);
    if (existing) await ctx.db.patch(existing._id, { teacherId: a.teacherId });
    else await ctx.db.insert("teaching", { classId: a.classId, subjectId: a.subjectId, teacherId: a.teacherId });
    return true;
  },
});

export const removeTeaching = mutation({
  args: { token: v.string(), id: v.id("teaching") },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    await ctx.db.delete(a.id);
    return true;
  },
});

/** Teacher view: each class they teach, with subjects and student list. */
export const myClasses = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token, ["teacher"]);
    const ids = await teacherClassIds(ctx, u._id);
    const out = [];
    for (const id of ids) {
      const c = await ctx.db.get(id);
      if (!c) continue;
      const rows = await ctx.db.query("teaching").withIndex("by_class", (q) => q.eq("classId", id)).collect();
      const subjects = [];
      for (const r of rows.filter((r) => r.teacherId === u._id)) {
        const s = await ctx.db.get(r.subjectId);
        if (s) subjects.push(s.name);
      }
      const students = await studentsOfClass(ctx, id);
      out.push({
        _id: id, name: c.name, subjects, isFormTeacher: c.formTeacherId === u._id,
        students: students.map((s) => ({ _id: s._id, name: s.name, username: s.username })),
      });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  },
});

/** Student view: subjects of my class and who teaches them. */
export const mySubjects = query({
  args: { token: v.string(), studentId: v.optional(v.id("users")) },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["student", "parent"]);
    let classId = u.classId;
    if (u.role === "parent") {
      if (!a.studentId || !u.childIds?.includes(a.studentId)) return fail("Choose one of your children.");
      classId = (await ctx.db.get(a.studentId))?.classId;
    }
    if (!classId) return [];
    const rows = await ctx.db.query("teaching").withIndex("by_class", (q) => q.eq("classId", classId!)).collect();
    const out = [];
    for (const r of rows) {
      const s = await ctx.db.get(r.subjectId);
      const t = await ctx.db.get(r.teacherId);
      if (s) out.push({ subjectId: s._id, name: s.name, teacherName: t?.name ?? "Unassigned" });
    }
    return out.sort((x, y) => x.name.localeCompare(y.name));
  },
});
