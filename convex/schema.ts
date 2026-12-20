import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const role = v.union(v.literal("admin"), v.literal("teacher"), v.literal("student"), v.literal("parent"));

const question = v.object({
  id: v.string(),
  type: v.union(v.literal("mcq"), v.literal("tf"), v.literal("short")),
  text: v.string(),
  options: v.array(v.string()),
  // mcq/tf: index of the correct option as string; short: accepted answers separated by "|"
  answer: v.string(),
  marks: v.number(),
});

export default defineSchema({
  users: defineTable({
    role,
    name: v.string(),
    username: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    passHash: v.string(),
    salt: v.string(),
    mustChange: v.boolean(),
    active: v.boolean(),
    classId: v.optional(v.id("classes")),
    childIds: v.optional(v.array(v.id("users"))),
    avatarId: v.optional(v.id("_storage")),
    createdAt: v.number(),
  })
    .index("by_username", ["username"])
    .index("by_role", ["role"])
    .index("by_class", ["classId"]),

  sessions: defineTable({
    userId: v.id("users"),
    token: v.string(),
    expires: v.number(),
  }).index("by_token", ["token"]).index("by_user", ["userId"]),

  classes: defineTable({
    name: v.string(),
    formTeacherId: v.optional(v.id("users")),
  }),

  subjects: defineTable({ name: v.string(), code: v.optional(v.string()) }),

  // a teacher teaches a subject in a class
  teaching: defineTable({
    classId: v.id("classes"),
    subjectId: v.id("subjects"),
    teacherId: v.id("users"),
  }).index("by_class", ["classId"]).index("by_teacher", ["teacherId"]),

  timetable: defineTable({
    classId: v.id("classes"),
    day: v.number(), // 1 = Monday ... 5 = Friday (6, 7 allowed)
    start: v.string(),
    end: v.string(),
    subjectId: v.id("subjects"),
    teacherId: v.optional(v.id("users")),
    room: v.optional(v.string()),
  }).index("by_class", ["classId"]),

  messages: defineTable({
    fromId: v.id("users"),
    audience: v.union(v.literal("all"), v.literal("role"), v.literal("class"), v.literal("user")),
    toRole: v.optional(role),
    toClassId: v.optional(v.id("classes")),
    toUserId: v.optional(v.id("users")),
    subject: v.string(),
    body: v.string(),
    attachments: v.optional(v.array(v.object({ storageId: v.id("_storage"), name: v.string(), size: v.number(), mime: v.string() }))),
    createdAt: v.number(),
  }),
  messageReads: defineTable({ messageId: v.id("messages"), userId: v.id("users") })
    .index("by_user", ["userId"]).index("by_message_user", ["messageId", "userId"]),

  assignments: defineTable({
    teacherId: v.id("users"),
    classId: v.id("classes"),
    subjectId: v.id("subjects"),
    title: v.string(),
    instructions: v.string(),
    dueDate: v.number(),
    maxScore: v.number(),
    attachmentId: v.optional(v.id("_storage")),
    attachmentName: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_teacher", ["teacherId"]).index("by_class", ["classId"]),

  submissions: defineTable({
    assignmentId: v.id("assignments"),
    studentId: v.id("users"),
    text: v.optional(v.string()),
    fileId: v.optional(v.id("_storage")),
    fileName: v.optional(v.string()),
    submittedAt: v.number(),
    score: v.optional(v.number()),
    feedback: v.optional(v.string()),
    gradedAt: v.optional(v.number()),
  }).index("by_assignment", ["assignmentId"]).index("by_student", ["studentId"])
    .index("by_assignment_student", ["assignmentId", "studentId"]),

  cbts: defineTable({
    teacherId: v.id("users"),
    classId: v.id("classes"),
    subjectId: v.id("subjects"),
    kind: v.union(v.literal("cbt"), v.literal("exam")),
    title: v.string(),
    instructions: v.string(),
    durationMins: v.number(),
    startAt: v.number(),
    endAt: v.number(),
    maxAttempts: v.number(),
    shuffle: v.boolean(),
    showResults: v.boolean(),
    published: v.boolean(),
    questions: v.array(question),
    createdAt: v.number(),
  }).index("by_teacher", ["teacherId"]).index("by_class", ["classId"]),

  attempts: defineTable({
    cbtId: v.id("cbts"),
    studentId: v.id("users"),
    startedAt: v.number(),
    deadline: v.number(),
    order: v.array(v.string()), // question ids in the order shown to this student
    answers: v.record(v.string(), v.string()),
    submittedAt: v.optional(v.number()),
    score: v.optional(v.number()),
    total: v.optional(v.number()),
  }).index("by_cbt", ["cbtId"]).index("by_student", ["studentId"]).index("by_cbt_student", ["cbtId", "studentId"]),

  attendance: defineTable({
    classId: v.id("classes"),
    date: v.string(), // YYYY-MM-DD
    takenBy: v.id("users"),
    records: v.array(v.object({
      studentId: v.id("users"),
      status: v.union(v.literal("present"), v.literal("absent"), v.literal("late"), v.literal("excused")),
    })),
  }).index("by_class_date", ["classId", "date"]).index("by_class", ["classId"]),

  folders: defineTable({
    name: v.string(),
    color: v.string(),
    parentId: v.optional(v.id("folders")),
    createdBy: v.id("users"),
    createdAt: v.number(),
  }).index("by_parent", ["parentId"]),

  documents: defineTable({
    folderId: v.optional(v.id("folders")),
    name: v.string(),
    fileId: v.id("_storage"),
    size: v.number(),
    mime: v.string(),
    addedBy: v.id("users"),
    createdAt: v.number(),
  }).index("by_folder", ["folderId"]),

  // live chats: "direct" = private between two people, "general" = school-wide (no classId) or a class room
  chats: defineTable({
    kind: v.union(v.literal("direct"), v.literal("general")),
    classId: v.optional(v.id("classes")),
    memberA: v.optional(v.id("users")),
    memberB: v.optional(v.id("users")),
    lastAt: v.number(),
    lastText: v.string(),
  }).index("by_kind", ["kind"]),

  chatMessages: defineTable({
    chatId: v.id("chats"),
    senderId: v.id("users"),
    text: v.string(),
    attachments: v.array(v.object({ storageId: v.id("_storage"), name: v.string(), size: v.number(), mime: v.string() })),
    createdAt: v.number(),
  }).index("by_chat", ["chatId"]),

  chatReads: defineTable({ chatId: v.id("chats"), userId: v.id("users"), lastReadAt: v.number() })
    .index("by_chat_user", ["chatId", "userId"]).index("by_user", ["userId"]),

  // who is online right now (refreshed by a heartbeat from the open app)
  presence: defineTable({ userId: v.id("users"), lastSeen: v.number() }).index("by_user", ["userId"]),
});
