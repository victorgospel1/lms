import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { fail, requireUser, round1, studentsOfClass, teachesClass } from "./lib";

type Q = Doc<"cbts">["questions"][number];

const questionV = v.object({
  id: v.string(),
  type: v.union(v.literal("mcq"), v.literal("tf"), v.literal("short")),
  text: v.string(),
  options: v.array(v.string()),
  answer: v.string(),
  marks: v.number(),
});

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Automatic marking of one answer. */
export function isCorrect(q: Q, given: string | undefined): boolean {
  if (given === undefined || given.trim() === "") return false;
  if (q.type === "short") return q.answer.split("|").some((a) => norm(a) !== "" && norm(a) === norm(given));
  return given === q.answer;
}

export function gradeAttempt(questions: Q[], answers: Record<string, string>) {
  let score = 0;
  let total = 0;
  for (const q of questions) {
    total += q.marks;
    if (isCorrect(q, answers[q.id])) score += q.marks;
  }
  return { score, total };
}

function cleanQuestions(questions: Q[], publish: boolean): Q[] {
  if (publish && questions.length === 0) fail("Add at least one question before publishing.");
  return questions.map((q, i) => {
    const n = i + 1;
    if (!q.text.trim()) fail(`Question ${n} has no text.`);
    if (!(q.marks > 0)) fail(`Question ${n} needs marks greater than 0.`);
    if (q.type === "tf") {
      if (q.answer !== "0" && q.answer !== "1") fail(`Question ${n}: choose True or False as the answer.`);
      return { ...q, text: q.text.trim(), options: ["True", "False"] };
    }
    if (q.type === "mcq") {
      const opts = q.options.map((o) => o.trim());
      if (opts.length < 2 || opts.some((o) => !o)) fail(`Question ${n}: provide at least two options and fill every option in.`);
      const idx = Number(q.answer);
      if (!Number.isInteger(idx) || idx < 0 || idx >= opts.length) fail(`Question ${n}: mark the correct option.`);
      return { ...q, text: q.text.trim(), options: opts };
    }
    if (!q.answer.split("|").some((a) => a.trim())) fail(`Question ${n}: enter the correct answer.`);
    return { ...q, text: q.text.trim(), options: [] };
  });
}

const cbtArgs = {
  classId: v.id("classes"), subjectId: v.id("subjects"), kind: v.union(v.literal("cbt"), v.literal("exam")), title: v.string(),
  instructions: v.string(), durationMins: v.number(), startAt: v.number(), endAt: v.number(), maxAttempts: v.number(),
  shuffle: v.boolean(), showResults: v.boolean(), published: v.boolean(), questions: v.array(questionV),
};

async function validate(ctx: MutationCtx, teacherId: Id<"users">, a: { classId: Id<"classes">; subjectId: Id<"subjects">; title: string; durationMins: number; startAt: number; endAt: number; maxAttempts: number; published: boolean; questions: Q[] }) {
  if (!(await teachesClass(ctx, teacherId, a.classId, a.subjectId))) fail("You are not assigned to teach that subject in that class.");
  if (!a.title.trim()) fail("Give the test a title.");
  if (!(a.durationMins >= 1 && a.durationMins <= 360)) fail("Duration must be between 1 and 360 minutes.");
  if (a.endAt <= a.startAt) fail("The closing time must be after the opening time.");
  if (!(a.maxAttempts >= 1 && a.maxAttempts <= 10)) fail("Attempts must be between 1 and 10.");
  return cleanQuestions(a.questions, a.published);
}

export const create = mutation({
  args: { token: v.string(), ...cbtArgs },
  handler: async (ctx, { token, ...a }) => {
    const u = await requireUser(ctx, token, ["teacher"]);
    const questions = await validate(ctx, u._id, a);
    return await ctx.db.insert("cbts", { ...a, title: a.title.trim(), instructions: a.instructions.trim(), questions, teacherId: u._id, createdAt: Date.now() });
  },
});

export const update = mutation({
  args: { token: v.string(), id: v.id("cbts"), ...cbtArgs },
  handler: async (ctx, { token, id, ...a }) => {
    const u = await requireUser(ctx, token, ["teacher"]);
    const cur = await ctx.db.get(id);
    if (!cur || cur.teacherId !== u._id) return fail("Test not found.");
    const attempts = await ctx.db.query("attempts").withIndex("by_cbt", (q) => q.eq("cbtId", id)).first();
    if (attempts && JSON.stringify(cur.questions) !== JSON.stringify(a.questions)) return fail("Students have already started this test, so its questions can no longer be edited.");
    const questions = await validate(ctx, u._id, a);
    await ctx.db.patch(id, { ...a, title: a.title.trim(), instructions: a.instructions.trim(), questions });
    return true;
  },
});

export const setPublished = mutation({
  args: { token: v.string(), id: v.id("cbts"), published: v.boolean() },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["teacher"]);
    const cur = await ctx.db.get(a.id);
    if (!cur || cur.teacherId !== u._id) return fail("Test not found.");
    if (a.published && cur.questions.length === 0) return fail("Add questions before publishing.");
    await ctx.db.patch(a.id, { published: a.published });
    return true;
  },
});

export const remove = mutation({
  args: { token: v.string(), id: v.id("cbts") },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["teacher"]);
    const cur = await ctx.db.get(a.id);
    if (!cur || cur.teacherId !== u._id) return fail("Test not found.");
    for (const t of await ctx.db.query("attempts").withIndex("by_cbt", (q) => q.eq("cbtId", a.id)).collect()) await ctx.db.delete(t._id);
    await ctx.db.delete(a.id);
    return true;
  },
});

export const teacherList = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token, ["teacher"]);
    const rows = await ctx.db.query("cbts").withIndex("by_teacher", (q) => q.eq("teacherId", u._id)).order("desc").collect();
    const out = [];
    for (const r of rows) {
      const att = (await ctx.db.query("attempts").withIndex("by_cbt", (q) => q.eq("cbtId", r._id)).collect()).filter((x) => x.submittedAt);
      const best = new Map<string, number>();
      for (const x of att) best.set(x.studentId, Math.max(best.get(x.studentId) ?? 0, x.total ? (x.score! / x.total) * 100 : 0));
      const vals = [...best.values()];
      out.push({
        _id: r._id, title: r.title, kind: r.kind, published: r.published, startAt: r.startAt, endAt: r.endAt, durationMins: r.durationMins,
        questionCount: r.questions.length, className: (await ctx.db.get(r.classId))?.name ?? "?", subjectName: (await ctx.db.get(r.subjectId))?.name ?? "?",
        totalStudents: (await studentsOfClass(ctx, r.classId)).length, submitted: best.size, average: vals.length ? round1(vals.reduce((s, x) => s + x, 0) / vals.length) : null,
      });
    }
    return out;
  },
});

/** Full test including answers — teacher editing only. */
export const getForEdit = query({
  args: { token: v.string(), id: v.id("cbts") },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["teacher"]);
    const cur = await ctx.db.get(a.id);
    if (!cur || cur.teacherId !== u._id) return fail("Test not found.");
    const locked = !!(await ctx.db.query("attempts").withIndex("by_cbt", (q) => q.eq("cbtId", a.id)).first());
    return { ...cur, locked };
  },
});

export const results = query({
  args: { token: v.string(), id: v.id("cbts") },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["teacher", "admin"]);
    const cbt = await ctx.db.get(a.id);
    if (!cbt || (u.role === "teacher" && cbt.teacherId !== u._id)) return fail("Test not found.");
    const students = await studentsOfClass(ctx, cbt.classId);
    const attempts = (await ctx.db.query("attempts").withIndex("by_cbt", (q) => q.eq("cbtId", a.id)).collect()).filter((x) => x.submittedAt);
    const rows = students.map((s) => {
      const mine = attempts.filter((x) => x.studentId === s._id);
      const best = mine.sort((x, y) => (y.score ?? 0) / (y.total || 1) - (x.score ?? 0) / (x.total || 1))[0];
      return {
        studentId: s._id, name: s.name, username: s.username, attempts: mine.length,
        score: best?.score ?? null, total: best?.total ?? null, pct: best ? round1(((best.score ?? 0) / (best.total || 1)) * 100) : null, submittedAt: best?.submittedAt ?? null,
      };
    });
    const bestAttempts = students.flatMap((s) => {
      const mine = attempts.filter((x) => x.studentId === s._id).sort((x, y) => (y.score ?? 0) - (x.score ?? 0));
      return mine[0] ? [mine[0]] : [];
    });
    const pcts = rows.filter((r) => r.pct !== null).map((r) => r.pct as number);
    const analysis = cbt.questions.map((q, i) => ({
      n: i + 1, text: q.text, correctPct: bestAttempts.length ? round1((bestAttempts.filter((x) => isCorrect(q, x.answers[q.id])).length / bestAttempts.length) * 100) : null,
    }));
    return {
      title: cbt.title, kind: cbt.kind, className: (await ctx.db.get(cbt.classId))?.name ?? "?", subjectName: (await ctx.db.get(cbt.subjectId))?.name ?? "?",
      totalMarks: cbt.questions.reduce((s, q) => s + q.marks, 0), rows, analysis,
      stats: {
        students: students.length, submitted: pcts.length,
        average: pcts.length ? round1(pcts.reduce((s, x) => s + x, 0) / pcts.length) : null,
        highest: pcts.length ? Math.max(...pcts) : null, lowest: pcts.length ? Math.min(...pcts) : null,
      },
    };
  },
});

// ───────────────────────── student side ─────────────────────────

export const studentList = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token, ["student"]);
    if (!u.classId) return [];
    const now = Date.now();
    const rows = (await ctx.db.query("cbts").withIndex("by_class", (q) => q.eq("classId", u.classId!)).order("desc").collect()).filter((r) => r.published);
    const out = [];
    for (const r of rows) {
      const mine = await ctx.db.query("attempts").withIndex("by_cbt_student", (q) => q.eq("cbtId", r._id).eq("studentId", u._id)).collect();
      const done = mine.filter((x) => x.submittedAt);
      const active = mine.find((x) => !x.submittedAt && x.deadline > now);
      const best = done.sort((x, y) => (y.score ?? 0) / (y.total || 1) - (x.score ?? 0) / (x.total || 1))[0];
      out.push({
        _id: r._id, title: r.title, kind: r.kind, instructions: r.instructions, durationMins: r.durationMins, startAt: r.startAt, endAt: r.endAt,
        questionCount: r.questions.length, totalMarks: r.questions.reduce((s, q) => s + q.marks, 0), maxAttempts: r.maxAttempts, showResults: r.showResults,
        subjectName: (await ctx.db.get(r.subjectId))?.name ?? "?",
        status: now < r.startAt ? "upcoming" : now > r.endAt ? "closed" : "open",
        attemptsUsed: done.length + (active ? 1 : 0), activeAttemptId: active?._id,
        bestAttemptId: best?._id, bestScore: r.showResults && best ? best.score : null, bestTotal: r.showResults && best ? best.total : null, submitted: done.length > 0,
      });
    }
    return out;
  },
});

export const start = mutation({
  args: { token: v.string(), cbtId: v.id("cbts") },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["student"]);
    const cbt = await ctx.db.get(a.cbtId);
    if (!cbt || !cbt.published || cbt.classId !== u.classId) return fail("This test is not available to you.");
    const now = Date.now();
    const mine = await ctx.db.query("attempts").withIndex("by_cbt_student", (q) => q.eq("cbtId", a.cbtId).eq("studentId", u._id)).collect();
    const active = mine.find((x) => !x.submittedAt && x.deadline > now);
    if (active) return active._id;
    // an abandoned attempt past its deadline is graded before we count attempts
    for (const x of mine.filter((x) => !x.submittedAt && x.deadline <= now)) await finalize(ctx, x._id);
    if (now < cbt.startAt) return fail("This test has not opened yet.");
    if (now > cbt.endAt) return fail("This test has closed.");
    if (mine.length >= cbt.maxAttempts) return fail("You have used all your attempts for this test.");
    let order = cbt.questions.map((q) => q.id);
    if (cbt.shuffle) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const deadline = Math.min(now + cbt.durationMins * 60_000, cbt.endAt);
    const id = await ctx.db.insert("attempts", { cbtId: a.cbtId, studentId: u._id, startedAt: now, deadline, order, answers: {} });
    await ctx.scheduler.runAt(deadline + 15_000, internal.cbt.autoSubmit, { attemptId: id });
    return id;
  },
});

/** Questions for an in-progress attempt — never includes the answers. */
export const attempt = query({
  args: { token: v.string(), attemptId: v.id("attempts") },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["student"]);
    const at = await ctx.db.get(a.attemptId);
    if (!at || at.studentId !== u._id) return fail("Attempt not found.");
    const cbt = await ctx.db.get(at.cbtId);
    if (!cbt) return fail("Test not found.");
    const byId = new Map(cbt.questions.map((q) => [q.id, q]));
    return {
      title: cbt.title, kind: cbt.kind, instructions: cbt.instructions, subjectName: (await ctx.db.get(cbt.subjectId))?.name ?? "",
      submitted: !!at.submittedAt, deadline: at.deadline, serverNow: Date.now(), answers: at.answers,
      questions: at.order.flatMap((id) => {
        const q = byId.get(id);
        return q ? [{ id: q.id, type: q.type, text: q.text, options: q.options, marks: q.marks }] : [];
      }),
    };
  },
});

export const saveAnswers = mutation({
  args: { token: v.string(), attemptId: v.id("attempts"), answers: v.record(v.string(), v.string()) },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["student"]);
    const at = await ctx.db.get(a.attemptId);
    if (!at || at.studentId !== u._id) return fail("Attempt not found.");
    if (at.submittedAt || Date.now() > at.deadline + 20_000) return false;
    await ctx.db.patch(at._id, { answers: a.answers });
    return true;
  },
});

async function finalize(ctx: MutationCtx, attemptId: Id<"attempts">, answers?: Record<string, string>) {
  const at = await ctx.db.get(attemptId);
  if (!at || at.submittedAt) return at;
  const cbt = await ctx.db.get(at.cbtId);
  if (!cbt) return at;
  const final = answers ?? at.answers;
  const { score, total } = gradeAttempt(cbt.questions, final);
  await ctx.db.patch(attemptId, { answers: final, submittedAt: Date.now(), score, total });
  return await ctx.db.get(attemptId);
}

export const submit = mutation({
  args: { token: v.string(), attemptId: v.id("attempts"), answers: v.optional(v.record(v.string(), v.string())) },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["student"]);
    const at = await ctx.db.get(a.attemptId);
    if (!at || at.studentId !== u._id) return fail("Attempt not found.");
    // answers sent after the deadline (plus a short grace for network delay) are ignored; saved answers are used
    const useSent = a.answers && Date.now() <= at.deadline + 20_000;
    await finalize(ctx, a.attemptId, useSent ? a.answers : undefined);
    return true;
  },
});

export const autoSubmit = internalMutation({
  args: { attemptId: v.id("attempts") },
  handler: async (ctx, a) => {
    await finalize(ctx, a.attemptId);
  },
});

export const result = query({
  args: { token: v.string(), attemptId: v.id("attempts") },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token, ["student"]);
    const at = await ctx.db.get(a.attemptId);
    if (!at || at.studentId !== u._id) return fail("Attempt not found.");
    if (!at.submittedAt) return fail("This attempt has not been submitted yet.");
    const cbt = await ctx.db.get(at.cbtId);
    if (!cbt) return fail("Test not found.");
    const base = { title: cbt.title, kind: cbt.kind, subjectName: (await ctx.db.get(cbt.subjectId))?.name ?? "", submittedAt: at.submittedAt, showResults: cbt.showResults, cbtId: cbt._id };
    if (!cbt.showResults) return { ...base, score: null, total: null, pct: null, review: null };
    const review = cbt.questions.map((q) => {
      const given = at.answers[q.id];
      const show = (x: string | undefined) => (x === undefined || x === "" ? null : q.type === "short" ? x : q.options[Number(x)] ?? null);
      return {
        text: q.text, type: q.type, marks: q.marks, yourAnswer: show(given), correctAnswer: q.type === "short" ? q.answer.split("|")[0].trim() : q.options[Number(q.answer)],
        correct: isCorrect(q, given),
      };
    });
    return { ...base, score: at.score ?? 0, total: at.total ?? 0, pct: round1(((at.score ?? 0) / (at.total || 1)) * 100), review };
  },
});
