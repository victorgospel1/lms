// Change the name here to rebrand the whole app.
export const APP_NAME = "House on the Rock, Aba";
export const APP_TAGLINE = "Learning management for schools";
export type Role = "admin" | "teacher" | "student" | "parent";
export const ROLES: Role[] = ["admin", "teacher", "student", "parent"];
export const ROLE_LABEL: Record<Role, string> = { admin: "Administrator", teacher: "Teacher", student: "Student", parent: "Parent" };

// Top banner shown above every portal page. The messages rotate automatically.
// Set BANNER_MESSAGES to [] to hide the banner.
export const BANNER_MESSAGES: { icon: string; text: string }[] = [
  { icon: "fa-bullhorn", text: "Welcome to House on the Rock, Aba." },
  { icon: "fa-file-pen", text: "Check your assignments regularly and submit before the deadline." },
  { icon: "fa-laptop-code", text: "CBTs and exams are graded automatically the moment you submit." },
  { icon: "fa-comments", text: "Read your messages for the latest notices from the school." },
];
export const BANNER_INTERVAL_MS = 5000;

// A student passes a CBT or exam at this percentage or higher (shows the "Good job" celebration).
export const PASS_MARK = 50;
// 70% and above shows "Good job"; between PASS_MARK and this shows the "average" screen; below PASS_MARK shows "You tried your best".
export const GOOD_MARK = 70;
