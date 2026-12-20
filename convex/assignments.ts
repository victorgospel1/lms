import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { fail, requireUser, studentsOfClass, teachesClass } from "./lib";

export const create = mutation({
  args: {
    token: v.string(), classId: v.id("classes"), subjectId: v.id("subjects"), title: v.string(), instructions: v.string(),
    dueDate: v.number(), maxScore: v.number(), attachmentId: v.optional(v.id("_storage")), attachmentName: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["teacher"]);
    if (!(await teachesClass(ctx, u._id, a.classId, a.subjectId))) return fail("You are not assigned to teach that subject in that class.");
    if (!a.title.trim()) return fail("Give the assignment a title.");
    if (a.maxScore <= 0 || a.maxScore > 1000) return fail("Maximum score must be between 1 and 1000.");
    if (a.dueDate < Date.now() - 60_000) return fail("The deadline must be in the future.");
    return await ctx.db.insert("assignments", {
      teacherId: u._id, classId: a.classId, subjectId: a.subjectId, title: a.title.trim(), instructions: a.instructions.trim(),
      dueDate: a.dueDate, maxScore: a.maxScore, attachmentId: a.attachmentId, attachmentName: a.attachmentName, createdAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { token: v.string(), id: v.id("assignments") },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["teacher", "admin"]);
    const as = await ctx.db.get(a.id);
    if (!as) return fail("Assignment not found.");
    if (u.role === "teacher" && as.teacherId !== u._id) return fail("This is not your assignment.");
    for (const s of await ctx.db.query("submissions").withIndex("by_assignment", (q) => q.eq("assignmentId", a.id)).collect()) await ctx.db.delete(s._id);
    await ctx.db.delete(a.id);
    return true;
  },
});

export const teacherList = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token, ["teacher"]);
    const rows = await ctx.db.query("assignments").withIndex("by_teacher", (q) => q.eq("teacherId", u._id)).order("desc").collect();
    const out = [];
    for (const r of rows) {
      const subs = await ctx.db.query("submissions").withIndex("by_assignment", (q) => q.eq("assignmentId", r._id)).collect();
      out.push({
        _id: r._id, title: r.title, dueDate: r.dueDate, maxScore: r.maxScore, createdAt: r.createdAt,
        className: (await ctx.db.get(r.classId))?.name ?? "?", subjectName: (await ctx.db.get(r.subjectId))?.name ?? "?",
        totalStudents: (await studentsOfClass(ctx, r.classId)).length, submitted: subs.length, graded: subs.filter((s) => s.score !== undefined).length,
      });
    }
    return out;
  },
});

export const detail = query({
  args: { token: v.string(), id: v.id("assignments") },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["teacher", "admin"]);
    const as = await ctx.db.get(a.id);
    if (!as) return fail("Assignment not found.");
    if (u.role === "teacher" && as.teacherId !== u._id) return fail("This is not your assignment.");
    const students = await studentsOfClass(ctx, as.classId);
    const subs = await ctx.db.query("submissions").withIndex("by_assignment", (q) => q.eq("assignmentId", a.id)).collect();
    const rows = [];
    for (const s of students) {
      const sub = subs.find((x) => x.studentId === s._id);
      rows.push({
        studentId: s._id, name: s.name, username: s.username,
        submission: sub && {
          _id: sub._id, text: sub.text, fileName: sub.fileName, fileUrl: sub.fileId ? await ctx.storage.getUrl(sub.fileId) : null,
          submittedAt: sub.submittedAt, late: sub.submittedAt > as.dueDate, score: sub.score, feedback: sub.feedback,
        },
      });
    }
    return {
      _id: as._id, title: as.title, instructions: as.instructions, dueDate: as.dueDate, maxScore: as.maxScore,
      className: (await ctx.db.get(as.classId))?.name ?? "?", subjectName: (await ctx.db.get(as.subjectId))?.name ?? "?",
      attachmentName: as.attachmentName, attachmentUrl: as.attachmentId ? await ctx.storage.getUrl(as.attachmentId) : null, rows,
    };
  },
});

export const grade = mutation({
  args: { token: v.string(), submissionId: v.id("submissions"), score: v.number(), feedback: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["teacher"]);
    const sub = await ctx.db.get(a.submissionId);
    if (!sub) return fail("Submission not found.");
    const as = await ctx.db.get(sub.assignmentId);
    if (!as || as.teacherId !== u._id) return fail("This is not your assignment.");
    if (!Number.isFinite(a.score) || a.score < 0 || a.score > as.maxScore) return fail(`Score must be between 0 and ${as.maxScore}.`);
    await ctx.db.patch(sub._id, { score: a.score, feedback: a.feedback?.trim() || undefined, gradedAt: Date.now() });
    return true;
  },
});

export const studentList = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token, ["student"]);
    if (!u.classId) return [];
    const rows = await ctx.db.query("assignments").withIndex("by_class", (q) => q.eq("classId", u.classId!)).order("desc").collect();
    const out = [];
    for (const r of rows) {
      const sub = await ctx.db.query("submissions").withIndex("by_assignment_student", (q) => q.eq("assignmentId", r._id).eq("studentId", u._id)).unique();
      const teacher = await ctx.db.get(r.teacherId);
      out.push({
        _id: r._id, title: r.title, instructions: r.instructions, dueDate: r.dueDate, maxScore: r.maxScore,
        subjectName: (await ctx.db.get(r.subjectId))?.name ?? "?", teacherName: teacher?.name ?? "?",
        attachmentName: r.attachmentName, attachmentUrl: r.attachmentId ? await ctx.storage.getUrl(r.attachmentId) : null,
        submission: sub && {
          text: sub.text, fileName: sub.fileName, fileUrl: sub.fileId ? await ctx.storage.getUrl(sub.fileId) : null,
          submittedAt: sub.submittedAt, late: sub.submittedAt > r.dueDate, score: sub.score, feedback: sub.feedback,
        },
      });
    }
    return out;
  },
});

export const submit = mutation({
  args: {
    token: v.string(), assignmentId: v.id("assignments"), text: v.optional(v.string()),
    fileId: v.optional(v.id("_storage")), fileName: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["student"]);
    const as = await ctx.db.get(a.assignmentId);
    if (!as || as.classId !== u.classId) return fail("Assignment not found.");
    if (!a.text?.trim() && !a.fileId) return fail("Write an answer or attach a file before submitting.");
    const existing = await ctx.db.query("submissions").withIndex("by_assignment_student", (q) => q.eq("assignmentId", a.assignmentId).eq("studentId", u._id)).unique();
    if (existing?.score !== undefined) return fail("This work has already been graded and can no longer be changed.");
    const data = { text: a.text?.trim() || undefined, fileId: a.fileId ?? existing?.fileId, fileName: a.fileId ? a.fileName : existing?.fileName, submittedAt: Date.now() };
    if (existing) await ctx.db.patch(existing._id, data);
    else await ctx.db.insert("submissions", { assignmentId: a.assignmentId, studentId: u._id, ...data });
    return { late: Date.now() > as.dueDate };
  },
});
