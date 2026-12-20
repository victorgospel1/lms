/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");

async function bootstrap() {
  const t = convexTest(schema, modules);
  await t.mutation(api.auth.setupAdmin, { name: "Ada Admin", username: "admin", password: "admin123" });
  const admin = await t.mutation(api.auth.login, { username: "admin", password: "admin123", role: "admin" });
  const A = admin.token;
  const classId = await t.mutation(api.academics.createClass, { token: A, name: "JSS 1" });
  const math = await t.mutation(api.academics.createSubject, { token: A, name: "Mathematics" });
  const eng = await t.mutation(api.academics.createSubject, { token: A, name: "English" });
  const tch = await t.mutation(api.users.create, { token: A, role: "teacher", name: "Mr Obi", password: "teach123" });
  const tch2 = await t.mutation(api.users.create, { token: A, role: "teacher", name: "Mrs Eze", password: "teach123" });
  await t.mutation(api.academics.assignTeacher, { token: A, classId, subjectId: math, teacherId: tch.id });
  await t.mutation(api.academics.assignTeacher, { token: A, classId, subjectId: eng, teacherId: tch2.id });
  const s1 = await t.mutation(api.users.create, { token: A, role: "student", name: "Chika", password: "stud123", classId });
  const s2 = await t.mutation(api.users.create, { token: A, role: "student", name: "Bayo", password: "stud123", classId });
  const par = await t.mutation(api.users.create, { token: A, role: "parent", name: "Mrs Chika", password: "par1234", childIds: [s1.id] });
  const login = async (username: string, role: "teacher" | "student" | "parent") =>
    (await t.mutation(api.auth.login, { username, password: role === "teacher" ? "teach123" : role === "student" ? "stud123" : "par1234", role })).token;
  return { t, A, classId, math, eng, tch, tch2, s1, s2, par, T: await login(tch.username, "teacher"), T2: await login(tch2.username, "teacher"), S1: await login(s1.username, "student"), S2: await login(s2.username, "student"), P: await login(par.username, "parent") };
}

const questions = [
  { id: "q1", type: "mcq" as const, text: "2 + 2 = ?", options: ["3", "4", "5"], answer: "1", marks: 2 },
  { id: "q2", type: "tf" as const, text: "The earth is flat", options: [], answer: "1", marks: 1 },
  { id: "q3", type: "short" as const, text: "Capital of Nigeria", options: [], answer: "Abuja|abuja fct", marks: 2 },
];

describe("auth", () => {
  test("setup only once, wrong role/password rejected, usernames auto-generated", async () => {
    const b = await bootstrap();
    await expect(b.t.mutation(api.auth.setupAdmin, { name: "x", username: "y", password: "123456" })).rejects.toThrow();
    await expect(b.t.mutation(api.auth.login, { username: "admin", password: "bad", role: "admin" })).rejects.toThrow("Invalid");
    await expect(b.t.mutation(api.auth.login, { username: "admin", password: "admin123", role: "student" })).rejects.toThrow("Invalid");
    expect(b.s1.username).toBe("stu0001");
    expect(b.s2.username).toBe("stu0002");
    expect(await b.t.query(api.auth.me, { token: b.S1 })).toMatchObject({ role: "student", mustChange: true });
    await b.t.mutation(api.auth.changePassword, { token: b.S1, current: "stud123", next: "newpass1" });
    expect(await b.t.query(api.auth.me, { token: b.S1 })).toMatchObject({ mustChange: false });
    await b.t.mutation(api.auth.login, { username: b.s1.username, password: "newpass1", role: "student" });
  });
  test("admin only functions are protected; admin can reset a password", async () => {
    const b = await bootstrap();
    await expect(b.t.query(api.users.list, { token: b.S1 })).rejects.toThrow("permission");
    await expect(b.t.mutation(api.users.create, { token: b.T, role: "student", name: "x", password: "123456" })).rejects.toThrow("permission");
    await b.t.mutation(api.users.resetPassword, { token: b.A, id: b.s1.id, password: "reset99" });
    await expect(b.t.query(api.auth.me, { token: b.S1 })).resolves.toBeNull();
    await b.t.mutation(api.auth.login, { username: b.s1.username, password: "reset99", role: "student" });
  });
});

describe("cbt auto grading", () => {
  test("teacher publishes, student takes, auto-grades, hides answers, enforces attempts", async () => {
    const b = await bootstrap();
    const now = Date.now();
    const id = await b.t.mutation(api.cbt.create, {
      token: b.T, classId: b.classId, subjectId: b.math, kind: "cbt", title: "Quiz 1", instructions: "", durationMins: 30,
      startAt: now - 1000, endAt: now + 3_600_000, maxAttempts: 1, shuffle: true, showResults: true, published: true, questions,
    });
    // teacher cannot create for a subject they don't teach
    await expect(b.t.mutation(api.cbt.create, {
      token: b.T, classId: b.classId, subjectId: b.eng, kind: "cbt", title: "x", instructions: "", durationMins: 5, startAt: now, endAt: now + 1000, maxAttempts: 1, shuffle: false, showResults: true, published: false, questions,
    })).rejects.toThrow("not assigned");
    const list = await b.t.query(api.cbt.studentList, { token: b.S1 });
    expect(list).toHaveLength(1);
    expect(list[0].status).toBe("open");
    const attemptId = await b.t.mutation(api.cbt.start, { token: b.S1, cbtId: id });
    const view = await b.t.query(api.cbt.attempt, { token: b.S1, attemptId });
    expect(view.questions).toHaveLength(3);
    expect(JSON.stringify(view)).not.toContain("Abuja");
    expect(view.questions[0]).not.toHaveProperty("answer");
    // other student cannot open it
    await expect(b.t.query(api.cbt.attempt, { token: b.S2, attemptId })).rejects.toThrow();
    // 2 + 2 correct (2), tf wrong (0), short case-insensitive correct (2) => 4/5
    await b.t.mutation(api.cbt.saveAnswers, { token: b.S1, attemptId, answers: { q1: "1" } });
    await b.t.mutation(api.cbt.submit, { token: b.S1, attemptId, answers: { q1: "1", q2: "0", q3: "  ABUJA " } });
    const r = await b.t.query(api.cbt.result, { token: b.S1, attemptId });
    expect(r.score).toBe(4);
    expect(r.total).toBe(5);
    expect(r.pct).toBe(80);
    expect(r.review!.map((x) => x.correct)).toEqual([true, false, true]);
    await expect(b.t.mutation(api.cbt.start, { token: b.S1, cbtId: id })).rejects.toThrow("attempts");
    const res = await b.t.query(api.cbt.results, { token: b.T, id });
    expect(res.stats).toMatchObject({ students: 2, submitted: 1, average: 80, highest: 80 });
    expect(res.rows.find((x) => x.name === "Bayo")!.score).toBeNull();
    expect(res.analysis.map((x) => x.correctPct)).toEqual([100, 0, 100]);
    // another teacher cannot see results
    await expect(b.t.query(api.cbt.results, { token: b.T2, id })).rejects.toThrow();
  });

  test("scheduled auto-submit grades a abandoned attempt; closed/unpublished tests blocked", async () => {
    const b = await bootstrap();
    const now = Date.now();
    const mk = (over: object) => b.t.mutation(api.cbt.create, {
      token: b.T, classId: b.classId, subjectId: b.math, kind: "exam", title: "Exam", instructions: "", durationMins: 1,
      startAt: now - 1000, endAt: now + 3_600_000, maxAttempts: 2, shuffle: false, showResults: false, published: true, questions, ...over,
    });
    const id = await mk({});
    const draft = await mk({ published: false });
    expect(await b.t.query(api.cbt.studentList, { token: b.S1 })).toHaveLength(1);
    await expect(b.t.mutation(api.cbt.start, { token: b.S1, cbtId: draft })).rejects.toThrow("not available");
    const attemptId = await b.t.mutation(api.cbt.start, { token: b.S1, cbtId: id });
    await b.t.mutation(api.cbt.saveAnswers, { token: b.S1, attemptId, answers: { q1: "1", q3: "abuja" } });
    // starting again resumes the same attempt
    expect(await b.t.mutation(api.cbt.start, { token: b.S1, cbtId: id })).toBe(attemptId);
    // simulate the scheduled function firing
    await b.t.mutation(internalAutoSubmit(), { attemptId });
    const r = await b.t.query(api.cbt.result, { token: b.S1, attemptId });
    expect(r.score).toBeNull(); // results hidden by the teacher
    const res = await b.t.query(api.cbt.results, { token: b.T, id });
    expect(res.rows.find((x) => x.name === "Chika")!.score).toBe(4);
  });

  test("validation rejects bad questions", async () => {
    const b = await bootstrap();
    const now = Date.now();
    const base = { token: b.T, classId: b.classId, subjectId: b.math, kind: "cbt" as const, title: "T", instructions: "", durationMins: 10, startAt: now, endAt: now + 1e6, maxAttempts: 1, shuffle: false, showResults: true, published: true };
    await expect(b.t.mutation(api.cbt.create, { ...base, questions: [] })).rejects.toThrow("at least one question");
    await expect(b.t.mutation(api.cbt.create, { ...base, questions: [{ id: "a", type: "mcq", text: "q", options: ["x", "y"], answer: "5", marks: 1 }] })).rejects.toThrow("correct option");
    await expect(b.t.mutation(api.cbt.create, { ...base, questions: [{ id: "a", type: "short", text: "q", options: [], answer: " ", marks: 1 }] })).rejects.toThrow("correct answer");
  });
});

import { internal } from "../convex/_generated/api";
function internalAutoSubmit() {
  return internal.cbt.autoSubmit;
}

describe("assignments, attendance, reports, messages", () => {
  test("assignment submit → grade → report card and parent access", async () => {
    const b = await bootstrap();
    const id = await b.t.mutation(api.assignments.create, {
      token: b.T, classId: b.classId, subjectId: b.math, title: "HW 1", instructions: "Do it", dueDate: Date.now() + 86_400_000, maxScore: 20,
    });
    expect(await b.t.query(api.assignments.studentList, { token: b.S1 })).toHaveLength(1);
    await expect(b.t.mutation(api.assignments.submit, { token: b.S1, assignmentId: id })).rejects.toThrow("Write an answer");
    await b.t.mutation(api.assignments.submit, { token: b.S1, assignmentId: id, text: "my answer" });
    const d = await b.t.query(api.assignments.detail, { token: b.T, id });
    expect(d.rows.filter((r) => r.submission)).toHaveLength(1);
    const sub = d.rows.find((r) => r.submission)!.submission!;
    await expect(b.t.mutation(api.assignments.grade, { token: b.T, submissionId: sub._id, score: 99 })).rejects.toThrow("between 0 and 20");
    await expect(b.t.mutation(api.assignments.grade, { token: b.T2, submissionId: sub._id, score: 10 })).rejects.toThrow();
    await b.t.mutation(api.assignments.grade, { token: b.T, submissionId: sub._id, score: 15, feedback: "Good" });
    await expect(b.t.mutation(api.assignments.submit, { token: b.S1, assignmentId: id, text: "edit" })).rejects.toThrow("already been graded");
    const rep = await b.t.query(api.reports.student, { token: b.S1 });
    expect(rep.subjects.find((s) => s.name === "Mathematics")).toMatchObject({ assignmentAvg: 75, overall: 75, grade: "A" });
    expect(rep.overall).toBe(75);
    // parent sees own child only
    expect((await b.t.query(api.reports.student, { token: b.P, studentId: b.s1.id })).overall).toBe(75);
    await expect(b.t.query(api.reports.student, { token: b.P, studentId: b.s2.id })).rejects.toThrow("cannot view");
    await expect(b.t.query(api.reports.student, { token: b.S2, studentId: b.s1.id })).rejects.toThrow();
    const cr = await b.t.query(api.reports.classReport, { token: b.T, classId: b.classId });
    expect(cr.students[0]).toMatchObject({ name: "Chika", position: 1 });
    const dash = await b.t.query(api.dashboard.teacher, { token: b.T });
    expect(dash.counts).toMatchObject({ students: 2, classes: 1, pendingGrading: 0 });
    const sd = await b.t.query(api.dashboard.student, { token: b.S1 });
    expect(sd.overall).toBe(75);
    expect((await b.t.query(api.dashboard.admin, { token: b.A })).counts).toMatchObject({ students: 2, teachers: 2, parents: 1, classes: 1 });
    expect((await b.t.query(api.dashboard.parent, { token: b.P })).children).toHaveLength(1);
  });

  test("attendance", async () => {
    const b = await bootstrap();
    const date = "2026-12-14";
    const roster = await b.t.query(api.attendance.roster, { token: b.T, classId: b.classId, date });
    expect(roster.students).toHaveLength(2);
    await b.t.mutation(api.attendance.save, { token: b.T, classId: b.classId, date, records: [{ studentId: b.s1.id, status: "present" }, { studentId: b.s2.id, status: "absent" }] });
    await b.t.mutation(api.attendance.save, { token: b.T, classId: b.classId, date: "2026-12-15", records: [{ studentId: b.s1.id, status: "late" }, { studentId: b.s2.id, status: "present" }] });
    const sum = await b.t.query(api.attendance.classSummary, { token: b.T, classId: b.classId });
    expect(sum.rows.find((r) => r.name === "Chika")).toMatchObject({ present: 1, late: 1, rate: 100 });
    expect(sum.rows.find((r) => r.name === "Bayo")).toMatchObject({ absent: 1, rate: 50 });
    expect((await b.t.query(api.reports.attendanceOf, { token: b.P, studentId: b.s1.id })).summary.rate).toBe(100);
    // teacher without the class cannot mark
    const other = await b.t.mutation(api.academics.createClass, { token: b.A, name: "JSS 2" });
    await expect(b.t.query(api.attendance.roster, { token: b.T, classId: other, date })).rejects.toThrow("do not teach");
  });

  test("messages: announcements reach the right people; replies limited to contacts", async () => {
    const b = await bootstrap();
    await b.t.mutation(api.messages.send, { token: b.A, audience: "role", toRole: "student", subject: "Welcome", body: "Hi students" });
    await b.t.mutation(api.messages.send, { token: b.A, audience: "class", toClassId: b.classId, subject: "Class news", body: "Trip" });
    await b.t.mutation(api.messages.send, { token: b.T, audience: "user", toUserId: b.s1.id, subject: "Well done", body: "Great quiz" });
    expect((await b.t.query(api.messages.inbox, { token: b.S1 })).map((m) => m.subject).sort()).toEqual(["Class news", "Well done", "Welcome"].sort());
    expect((await b.t.query(api.messages.inbox, { token: b.S2 })).map((m) => m.subject).sort()).toEqual(["Class news", "Welcome"].sort());
    expect((await b.t.query(api.messages.inbox, { token: b.P })).map((m) => m.subject)).toEqual(["Class news"]);
    expect(await b.t.query(api.messages.unreadCount, { token: b.S1 })).toBe(3);
    await b.t.mutation(api.messages.markAllRead, { token: b.S1 });
    expect(await b.t.query(api.messages.unreadCount, { token: b.S1 })).toBe(0);
    await expect(b.t.mutation(api.messages.send, { token: b.S1, audience: "all", subject: "x", body: "y" })).rejects.toThrow("Only administrators");
    await expect(b.t.mutation(api.messages.send, { token: b.S1, audience: "user", toUserId: b.s2.id, subject: "x", body: "y" })).rejects.toThrow("cannot message");
    await b.t.mutation(api.messages.send, { token: b.S1, audience: "user", toUserId: b.tch.id, subject: "Question", body: "Sir?" });
    expect((await b.t.query(api.messages.inbox, { token: b.T })).map((m) => m.subject)).toContain("Question");
  });

  test("timetable overlap, class deletion guards, teacher assignment replace", async () => {
    const b = await bootstrap();
    await b.t.mutation(api.timetable.addSlot, { token: b.A, classId: b.classId, day: 1, start: "08:00", end: "09:00", subjectId: b.math, teacherId: b.tch.id });
    await expect(b.t.mutation(api.timetable.addSlot, { token: b.A, classId: b.classId, day: 1, start: "08:30", end: "09:30", subjectId: b.eng })).rejects.toThrow("overlaps");
    expect((await b.t.query(api.timetable.mine, { token: b.S1 }))[0].slots).toHaveLength(1);
    expect((await b.t.query(api.timetable.mine, { token: b.T }))[0].slots).toHaveLength(1);
    expect((await b.t.query(api.timetable.mine, { token: b.T2 }))[0].slots).toHaveLength(0);
    await expect(b.t.mutation(api.academics.deleteClass, { token: b.A, id: b.classId })).rejects.toThrow("students");
    await b.t.mutation(api.academics.assignTeacher, { token: b.A, classId: b.classId, subjectId: b.math, teacherId: b.tch2.id });
    const ov = await b.t.query(api.academics.adminOverview, { token: b.A });
    expect(ov.classes[0].teaching.find((x) => x.subjectName === "Mathematics")!.teacherName).toBe("Mrs Eze");
    expect(ov.classes[0].students).toBe(2);
  });
});

describe("profile photo and sessions", () => {
  test("avatar upload, validation, removal and sign-out of other devices", async () => {
    const { t, S1, A } = await bootstrap();
    const png = await t.run(async (ctx) => ctx.storage.store(new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" })));
    await t.mutation(api.auth.setAvatar, { token: S1, storageId: png });
    const me = await t.query(api.auth.me, { token: S1 });
    expect(me?.avatarUrl).toBeTruthy();
    const txt = await t.run(async (ctx) => ctx.storage.store(new Blob(["hi"], { type: "text/plain" })));
    await expect(t.mutation(api.auth.setAvatar, { token: S1, storageId: txt })).rejects.toThrow(/image/);
    await t.mutation(api.auth.removeAvatar, { token: S1 });
    expect((await t.query(api.auth.me, { token: S1 }))?.avatarUrl).toBeUndefined();
    const second = (await t.query(api.auth.me, { token: S1 }))!;
    const again = await t.mutation(api.auth.login, { username: second.username, password: "stud123", role: "student" });
    expect(await t.query(api.auth.sessionCount, { token: S1 })).toBe(2);
    expect(await t.mutation(api.auth.signOutOthers, { token: S1 })).toBe(1);
    expect(await t.query(api.auth.me, { token: again.token })).toBeNull();
    expect(await t.query(api.auth.me, { token: S1 })).not.toBeNull();
    void A;
  });
});

describe("documents", () => {
  test("admins and teachers manage folders and files; everyone reads; permissions and cascade delete", async () => {
    const { t, A, T, T2, S1, P } = await bootstrap();
    const store = (n: string) => t.run(async (ctx) => ctx.storage.store(new Blob([n], { type: "application/pdf" })));
    const f1 = await t.mutation(api.documents.createFolder, { token: T, name: "Term 1 Notes" });
    await expect(t.mutation(api.documents.createFolder, { token: T, name: "term 1 notes" })).rejects.toThrow(/already exists/);
    await expect(t.mutation(api.documents.createFolder, { token: S1, name: "Nope" })).rejects.toThrow(/permission/);
    const sub = await t.mutation(api.documents.createFolder, { token: T, name: "Maths", parentId: f1 });
    await t.mutation(api.documents.addDocument, { token: T, folderId: sub, name: "a.pdf", storageId: await store("a"), size: 10, mime: "application/pdf" });
    await t.mutation(api.documents.addDocument, { token: A, name: "root.pdf", storageId: await store("r"), size: 20, mime: "application/pdf" });
    await expect(t.mutation(api.documents.addDocument, { token: P, name: "x.pdf", storageId: await store("x"), size: 1, mime: "application/pdf" })).rejects.toThrow(/permission/);

    const root = await t.query(api.documents.list, { token: S1 });
    expect(root.canManage).toBe(false);
    expect(root.folders).toHaveLength(1);
    expect(root.folders[0]).toMatchObject({ name: "Term 1 Notes", fileCount: 1, subCount: 1 });
    expect(root.files.map((f) => f.name)).toEqual(["root.pdf"]);
    expect(root.files[0].url).toBeTruthy();
    const inner = await t.query(api.documents.list, { token: P, folderId: sub });
    expect(inner.path.map((p) => p.name)).toEqual(["Term 1 Notes", "Maths"]);
    expect(inner.files).toHaveLength(1);

    const doc = inner.files[0]._id;
    await expect(t.mutation(api.documents.deleteDocument, { token: T2, documentId: doc })).rejects.toThrow(/added/);
    await expect(t.mutation(api.documents.deleteFolder, { token: T2, folderId: f1 })).rejects.toThrow(/created/);
    await t.mutation(api.documents.deleteFolder, { token: A, folderId: f1 });
    const after = await t.query(api.documents.list, { token: A });
    expect(after.folders).toHaveLength(0);
    expect(after.files).toHaveLength(1);
    expect(await t.run(async (ctx) => (await ctx.db.query("documents").collect()).length)).toBe(1);
  });
});

describe("chats and attachments", () => {
  test("rooms, private chats, permissions, files, unread counts and mail attachments", async () => {
    const { t, A, T, T2, S1, S2, P, classId, s1, tch } = await bootstrap();
    const file = async (name: string, mime = "application/pdf", size = 1000) => ({ storageId: await t.run(async (ctx) => ctx.storage.store(new Blob([name], { type: mime }))), name, size, mime });
    await t.mutation(api.chat.ensureRooms, { token: A });
    await t.mutation(api.chat.ensureRooms, { token: A }); // idempotent

    // everyone sees the school room; only class members see the class room
    const sRooms = await t.query(api.chat.rooms, { token: S1 });
    expect(sRooms.map((r) => r.title).sort()).toEqual(["Everyone", "JSS 1"]);
    expect((await t.query(api.chat.rooms, { token: T2 })).map((r) => r.title)).toContain("JSS 1");
    const school = sRooms.find((r) => r.title === "Everyone")!._id;
    const cls = sRooms.find((r) => r.title === "JSS 1")!._id;

    // posting text + a photo; unread counts for others
    await t.mutation(api.chat.send, { token: S1, chatId: cls, text: "Hello class", attachments: [await file("pic.png", "image/png")] });
    expect(await t.query(api.chat.unreadCount, { token: S2 })).toBe(1);
    expect(await t.query(api.chat.unreadCount, { token: S1 })).toBe(0);
    const msgs = await t.query(api.chat.messages, { token: S2, chatId: cls });
    expect(msgs[0]).toMatchObject({ text: "Hello class", mine: false, senderName: "Chika" });
    expect(msgs[0].attachments[0]).toMatchObject({ name: "pic.png", mime: "image/png" });
    await t.mutation(api.chat.markRead, { token: S2, chatId: cls });
    expect(await t.query(api.chat.unreadCount, { token: S2 })).toBe(0);

    // presence: online users appear in the active strip for people allowed to chat with them
    await t.mutation(api.chat.heartbeat, { token: T });
    expect((await t.query(api.chat.active, { token: S1 })).map((x) => x.name)).toEqual(["Mr Obi"]);
    expect(await t.query(api.chat.active, { token: S2 })).toHaveLength(1);
    expect(await t.query(api.chat.active, { token: T })).toHaveLength(0);

    // validation
    await expect(t.mutation(api.chat.send, { token: S1, chatId: cls, text: "  " })).rejects.toThrow(/Write a message/);
    await expect(t.mutation(api.chat.send, { token: S1, chatId: cls, text: "x", attachments: [await file("virus.exe")] })).rejects.toThrow(/not allowed/);
    await expect(t.mutation(api.chat.send, { token: S1, chatId: cls, text: "x", attachments: [await file("big.pdf", "application/pdf", 20 * 1024 * 1024)] })).rejects.toThrow(/15 MB/);
    await expect(t.mutation(api.chat.send, { token: P, chatId: school, text: "parents can post in the school room" })).resolves.toBeNull();

    // private chat: student -> own teacher ok, student -> other student not, one chat per pair
    const d1 = await t.mutation(api.chat.startDirect, { token: S1, userId: tch.id });
    expect(await t.mutation(api.chat.startDirect, { token: T, userId: s1.id })).toBe(d1);
    await expect(t.mutation(api.chat.startDirect, { token: S1, userId: (await t.query(api.auth.me, { token: S2 }))!._id })).rejects.toThrow(/cannot chat/);
    await t.mutation(api.chat.send, { token: S1, chatId: d1, text: "Sir, a question" });
    expect(await t.query(api.chat.messages, { token: T, chatId: d1 })).toHaveLength(1);
    await expect(t.query(api.chat.messages, { token: S2, chatId: d1 })).rejects.toThrow(/access/);
    await expect(t.mutation(api.chat.send, { token: T2, chatId: d1, text: "intruder" })).rejects.toThrow(/access/);
    const tr = await t.query(api.chat.rooms, { token: T });
    expect(tr.find((r) => r._id === d1)).toMatchObject({ title: "Chika", kind: "direct", unread: 1, lastText: "Sir, a question" });

    // deleting: own always, others only admin (anyone) or teachers in general rooms
    const mid = msgs[0]._id;
    await expect(t.mutation(api.chat.deleteMessage, { token: S2, messageId: mid })).rejects.toThrow(/your own/);
    await t.mutation(api.chat.deleteMessage, { token: T, messageId: mid }); // teacher in a general room
    expect(await t.query(api.chat.messages, { token: S1, chatId: cls })).toHaveLength(0);
    const dm = (await t.query(api.chat.messages, { token: S1, chatId: d1 }))[0]._id;
    await expect(t.mutation(api.chat.deleteMessage, { token: T, messageId: dm })).rejects.toThrow(/your own/); // teachers can only moderate general rooms
    await t.mutation(api.chat.deleteMessage, { token: S1, messageId: dm }); // the sender can delete their own
  });

  test("mail can carry attachments and rejects bad ones", async () => {
    const { t, T, S1, s1 } = await bootstrap();
    const f = async (name: string) => ({ storageId: await t.run(async (ctx) => ctx.storage.store(new Blob([name]))), name, size: 10, mime: "application/pdf" });
    await t.mutation(api.messages.send, { token: T, audience: "user", toUserId: s1.id, subject: "Worksheet", body: "See attached", attachments: [await f("work.pdf")] });
    await expect(t.mutation(api.messages.send, { token: T, audience: "user", toUserId: s1.id, subject: "x", body: "y", attachments: [await f("a.bat")] })).rejects.toThrow(/not allowed/);
    const inbox = await t.query(api.messages.inbox, { token: S1 });
    expect(inbox[0].attachments[0]).toMatchObject({ name: "work.pdf" });
    // an attachment alone is enough body
    await t.mutation(api.messages.send, { token: T, audience: "user", toUserId: s1.id, subject: "Only a file", body: "", attachments: [await f("only.pdf")] });
  });
});
