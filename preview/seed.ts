import { api } from "../convex/_generated/api";

const DAY = 86_400_000;
export async function seed(t: any) {
  await t.mutation(api.auth.setupAdmin, { name: "Mrs. Ada Obi", username: "admin", password: "admin123" });
  const A = (await t.mutation(api.auth.login, { username: "admin", password: "admin123", role: "admin" })).token;
  const cls = {} as Record<string, any>;
  for (const n of ["JSS 1", "JSS 2", "SS 1"]) cls[n] = await t.mutation(api.academics.createClass, { token: A, name: n });
  const subj = {} as Record<string, any>;
  for (const n of ["Mathematics", "English Language", "Basic Science", "Civic Education"]) subj[n] = await t.mutation(api.academics.createSubject, { token: A, name: n });
  const mk = async (role: string, name: string, extra: object = {}) => t.mutation(api.users.create, { token: A, role, name, password: "pass1234", ...extra });
  const obi = await mk("teacher", "Mr. Chidi Obi");
  const eze = await mk("teacher", "Mrs. Ngozi Eze");
  const bello = await mk("teacher", "Mr. Tunde Bello");
  await t.mutation(api.academics.updateClass, { token: A, id: cls["JSS 1"], name: "JSS 1", formTeacherId: obi.id });
  const pairs: [string, string, any][] = [["JSS 1", "Mathematics", obi], ["JSS 1", "English Language", eze], ["JSS 1", "Basic Science", bello], ["JSS 2", "Mathematics", obi], ["JSS 2", "Civic Education", eze], ["SS 1", "Mathematics", obi]];
  for (const [c, s, tc] of pairs) await t.mutation(api.academics.assignTeacher, { token: A, classId: cls[c], subjectId: subj[s], teacherId: tc.id });
  const names = ["Chika Okafor", "Bayo Adeyemi", "Amina Yusuf", "Tunde Bello", "Ifeoma Nwosu", "Emeka Eze", "Zainab Musa", "David Okon", "Grace Adebayo", "Samuel Ojo", "Blessing Udo", "Halima Sani"];
  const students: any[] = [];
  for (const [i, n] of names.entries()) students.push({ ...(await mk("student", n, { classId: cls[i < 8 ? "JSS 1" : "JSS 2"] })), name: n });
  await mk("parent", "Mr. Okafor", { childIds: [students[0].id, students[1].id] });
  const login = async (u: string, role: string) => (await t.mutation(api.auth.login, { username: u, password: "pass1234", role })).token;
  const T = await login(obi.username, "teacher");

  // timetable
  const slots: [number, string, string, string][] = [[1, "08:00", "09:00", "Mathematics"], [1, "09:00", "10:00", "English Language"], [2, "08:00", "09:00", "Basic Science"], [2, "10:30", "11:30", "Mathematics"], [3, "09:00", "10:00", "English Language"], [4, "08:00", "09:00", "Mathematics"], [5, "11:00", "12:00", "Basic Science"]];
  for (const [d, s, e, n] of slots) await t.mutation(api.timetable.addSlot, { token: A, classId: cls["JSS 1"], day: d, start: s, end: e, subjectId: subj[n] });

  // CBT + assignments (open now) and attendance
  const now = Date.now();
  const q = [
    { id: "a", type: "mcq", text: "What is 12 × 8?", options: ["86", "96", "108", "88"], answer: "1", marks: 2 },
    { id: "b", type: "mcq", text: "Which of these is a prime number?", options: ["21", "27", "29", "33"], answer: "2", marks: 2 },
    { id: "c", type: "tf", text: "A triangle has four sides.", options: [], answer: "1", marks: 1 },
    { id: "d", type: "short", text: "What is the square root of 144?", options: [], answer: "12|twelve", marks: 2 },
    { id: "e", type: "mcq", text: "Simplify: 3/4 + 1/4", options: ["1", "4/8", "3/16", "1/2"], answer: "0", marks: 2 },
  ];
  const cbt = await t.mutation(api.cbt.create, { token: T, classId: cls["JSS 1"], subjectId: subj["Mathematics"], kind: "cbt", title: "Week 6 Number Work Quiz", instructions: "Answer every question. Calculators are not allowed.", durationMins: 20, startAt: now - DAY, endAt: now + 6 * DAY, maxAttempts: 2, shuffle: true, showResults: true, published: true, questions: q });
  await t.mutation(api.cbt.create, { token: T, classId: cls["JSS 1"], subjectId: subj["Mathematics"], kind: "exam", title: "First Term Examination", instructions: "", durationMins: 45, startAt: now + 10 * DAY, endAt: now + 12 * DAY, maxAttempts: 1, shuffle: false, showResults: false, published: true, questions: q });
  await t.mutation(api.cbt.create, { token: T, classId: cls["JSS 1"], subjectId: subj["Mathematics"], kind: "cbt", title: "Algebra basics (draft)", instructions: "", durationMins: 15, startAt: now, endAt: now + 5 * DAY, maxAttempts: 1, shuffle: false, showResults: true, published: false, questions: q.slice(0, 2) });
  const asg = await t.mutation(api.assignments.create, { token: T, classId: cls["JSS 1"], subjectId: subj["Mathematics"], title: "Fractions — exercise 3", instructions: "Solve questions 1 to 10 on page 42 and show your working.", dueDate: now + 3 * DAY, maxScore: 20 });
  await t.mutation(api.assignments.create, { token: T, classId: cls["JSS 1"], subjectId: subj["Mathematics"], title: "Word problems", instructions: "Write a short answer to each question.", dueDate: now + 6 * DAY, maxScore: 10 });
  await t.mutation(api.messages.send, { token: A, audience: "all", subject: "Welcome to the new term", body: "Welcome back, everyone. Please check your timetable and complete any open assignments. Mid-term break starts on the 20th." });
  await t.mutation(api.messages.send, { token: A, audience: "role", toRole: "teacher", subject: "Staff meeting on Friday", body: "A short staff meeting holds on Friday at 2pm in the staff room." });

  // backdated history so the charts have a shape
  await t.run(async (ctx: any) => {
    const asg2 = await ctx.db.insert("assignments", { teacherId: obi.id, classId: cls["JSS 1"], subjectId: subj["Mathematics"], title: "Multiplication tables", instructions: "", dueDate: now - 20 * DAY, maxScore: 10, createdAt: now - 25 * DAY });
    const asg3 = await ctx.db.insert("assignments", { teacherId: obi.id, classId: cls["JSS 1"], subjectId: subj["Mathematics"], title: "Geometry sketches", instructions: "", dueDate: now - 8 * DAY, maxScore: 20, createdAt: now - 12 * DAY });
    await ctx.db.insert("assignments", { teacherId: obi.id, classId: cls["JSS 1"], subjectId: subj["Mathematics"], title: "Algebra revision sheet", instructions: "Complete the revision sheet.", dueDate: now - 2 * DAY, maxScore: 10, createdAt: now - 9 * DAY });
    const old = await ctx.db.insert("cbts", { teacherId: obi.id, classId: cls["JSS 1"], subjectId: subj["Mathematics"], kind: "cbt", title: "Week 2 quiz", instructions: "", durationMins: 15, startAt: now - 40 * DAY, endAt: now - 30 * DAY, maxAttempts: 1, shuffle: false, showResults: true, published: true, questions: q, createdAt: now - 40 * DAY });
    const old2 = await ctx.db.insert("cbts", { teacherId: obi.id, classId: cls["JSS 1"], subjectId: subj["Mathematics"], kind: "cbt", title: "Week 4 quiz", instructions: "", durationMins: 15, startAt: now - 20 * DAY, endAt: now - 12 * DAY, maxAttempts: 1, shuffle: false, showResults: true, published: true, questions: q, createdAt: now - 20 * DAY });
    await ctx.db.insert("cbts", { teacherId: obi.id, classId: cls["JSS 1"], subjectId: subj["Mathematics"], kind: "cbt", title: "Week 5 revision test", instructions: "", durationMins: 15, startAt: now - 9 * DAY, endAt: now - 3 * DAY, maxAttempts: 1, shuffle: false, showResults: true, published: true, questions: q, createdAt: now - 9 * DAY });
    const stu = students.slice(0, 8);
    let n = 0;
    for (const [i, s] of stu.entries()) {
      for (const [k, a, d] of [[asg2, 10, 20], [asg3, 20, 7]] as [any, number, number][]) {
        const score = Math.min(a, Math.round(a * (0.45 + ((i * 7 + k.length + d) % 50) / 100)));
        await ctx.db.insert("submissions", { assignmentId: k, studentId: s.id, text: "Done", submittedAt: now - (d + 1) * DAY, score, feedback: i % 3 === 0 ? "Good work, keep it up." : undefined, gradedAt: now - d * DAY });
      }
      for (const [c, d] of [[old, 35], [old2, 15]] as [any, number][]) {
        const ans: Record<string, string> = {};
        for (const qq of q) if (((n++ * 31 + i) % 10) > 2) ans[qq.id] = qq.type === "short" ? "12" : qq.answer;
        let score = 0; for (const qq of q) if (ans[qq.id] === qq.answer || (qq.type === "short" && ans[qq.id] === "12")) score += qq.marks;
        await ctx.db.insert("attempts", { cbtId: c, studentId: s.id, startedAt: now - d * DAY, deadline: now - d * DAY + 900_000, order: q.map((x) => x.id), answers: ans, submittedAt: now - d * DAY + 600_000, score, total: 9 });
      }
    }
    // a couple of submissions waiting to be graded for the current assignment
    for (const s of students.slice(0, 3)) await ctx.db.insert("submissions", { assignmentId: asg, studentId: s.id, text: "My answers: 1) 3/4 2) 5/8 3) 1/2 ...", submittedAt: now - (3 * 3600_000), });
  });
  // attendance for the last 10 days
  const jss1 = students.slice(0, 8);
  for (let d = 9; d >= 0; d--) {
    const dt = new Date(now - d * DAY);
    if ([0, 6].includes(dt.getDay())) continue;
    await t.mutation(api.attendance.save, { token: T, classId: cls["JSS 1"], date: dt.toISOString().slice(0, 10), records: jss1.map((s: any, i: number) => ({ studentId: s.id, status: (i * 3 + d) % 11 === 0 ? "absent" : (i + d) % 9 === 0 ? "late" : "present" })) });
  }
  // documents: folders and a few files
  const blob = async (txt: string, type: string) => t.run(async (ctx: any) => ctx.storage.store(new Blob([txt], { type })));
  const mkF = async (name: string, color: string, parentId?: any) => t.mutation(api.documents.createFolder, { token: A, name, color, parentId });
  const fNotes = await mkF("Term 1 Notes", "lime"), fSci = await mkF("Science Resources", "blue"), fForms = await mkF("School Forms", "yellow"), fTT = await mkF("Exam Timetables", "purple");
  await mkF("Mathematics", "orange", fNotes); await mkF("English", "slate", fNotes);
  const addD = async (folderId: any, name: string, mime: string, kb: number, tok: string) => t.mutation(api.documents.addDocument, { token: tok, folderId, name, storageId: await blob("x".repeat(40), mime), size: kb * 1024, mime });
  await addD(fNotes, "Fractions-Revision-Notes.pdf", "application/pdf", 842, T);
  await addD(fNotes, "Algebra-Worksheet.docx", "application/msword", 214, T);
  await addD(fSci, "Photosynthesis-Diagram.png", "image/png", 318, T);
  await addD(fSci, "Lab-Safety-Rules.pdf", "application/pdf", 96, A);
  await addD(fForms, "Admission-Form-2027.pdf", "application/pdf", 410, A);
  await addD(fTT, "First-Term-Exam-Timetable.xlsx", "application/vnd.ms-excel", 58, A);
  await addD(undefined, "Welcome-Pack-2026.pdf", "application/pdf", 1536, A);
  await addD(undefined, "School-Calendar.xlsx", "application/vnd.ms-excel", 72, A);
  await addD(undefined, "Parents-Handbook.docx", "application/msword", 640, A);
  // chats: general rooms, a class room conversation with a photo and a document, a private chat, and a mail with a file
  const fs = await import("node:fs"); const pth = await import("node:path");
  const img = fs.readFileSync(pth.resolve(__dirname, "../public/average.png"));
  const att = async (name: string, mime: string, bytes: any) => ({ storageId: await t.run(async (ctx: any) => ctx.storage.store(new Blob([bytes], { type: mime }))), name, size: bytes.length, mime });
  await t.mutation(api.chat.ensureRooms, { token: A });
  const tl = (await t.mutation(api.auth.login, { username: obi.username, password: "pass1234", role: "teacher" })).token;
  const sl = (await t.mutation(api.auth.login, { username: students[0].username, password: "pass1234", role: "student" })).token;
  const sl2 = (await t.mutation(api.auth.login, { username: students[1].username, password: "pass1234", role: "student" })).token;
  const rooms = await t.query(api.chat.rooms, { token: tl });
  for (const tk of [tl, sl2]) await t.mutation(api.chat.heartbeat, { token: tk });
  for (const [n, rl] of [["Mrs. Ngozi Eze", "teacher"], ["Mr. Tunde Bello", "teacher"]] as const) { const un = (await t.run(async (ctx: any) => (await ctx.db.query("users").collect()).find((x: any) => x.name === n).username)); await t.mutation(api.chat.heartbeat, { token: (await t.mutation(api.auth.login, { username: un, password: "pass1234", role: rl })).token }); }
  const jss1Room = rooms.find((r: any) => r.title === "JSS 1")._id, school = rooms.find((r: any) => r.title === "Everyone")._id;
  await t.mutation(api.chat.send, { token: A, chatId: school, text: "Good morning everyone. Mid-term break starts on the 20th. Please check your timetables." });
  await t.mutation(api.chat.send, { token: tl, chatId: jss1Room, text: "Here is the revision sheet for Friday's test." , attachments: [await att("Fractions-Revision-Sheet.pdf", "application/pdf", Buffer.from("%PDF-1.4 demo"))] });
  await t.mutation(api.chat.send, { token: sl2, chatId: jss1Room, text: "Thank you sir! Is question 4 in the test?" });
  await t.mutation(api.chat.send, { token: tl, chatId: jss1Room, text: "Yes, and this is the diagram you should study.", attachments: [await att("diagram.png", "image/png", img)] });
  await t.mutation(api.chat.send, { token: sl, chatId: jss1Room, text: "Got it, thanks!" });
  const dm = await t.mutation(api.chat.startDirect, { token: sl, userId: obi.id });
  await t.mutation(api.chat.send, { token: sl, chatId: dm, text: "Good afternoon sir, please can I submit my assignment tomorrow morning?" });
  await t.mutation(api.chat.send, { token: tl, chatId: dm, text: "Yes, that is fine. Bring it before first period." });
  await t.mutation(api.chat.send, { token: sl, chatId: dm, text: "Thank you sir. Here is a photo of my draft.", attachments: [await att("draft.png", "image/png", img)] });
  await t.mutation(api.messages.send, { token: A, audience: "role", toRole: "student", subject: "Revision timetable attached", body: "Please find the revision timetable attached.", attachments: [await att("Revision-Timetable.pdf", "application/pdf", Buffer.from("%PDF-1.4 demo")), await att("Cover.png", "image/png", img)] });
  await t.run(async (ctx: any) => { for (const u of await ctx.db.query("users").collect()) if (u.username !== "stu0012") await ctx.db.patch(u._id, { mustChange: false }); });
  return { teacher: obi.username, student: students[0].username, parent: "par0001" };
}
