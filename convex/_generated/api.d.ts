/* eslint-disable */
import type { ApiFromModules, FilterApi, FunctionReference } from "convex/server";
import type * as auth from "../auth.js";
import type * as users from "../users.js";
import type * as academics from "../academics.js";
import type * as timetable from "../timetable.js";
import type * as messages from "../messages.js";
import type * as assignments from "../assignments.js";
import type * as cbt from "../cbt.js";
import type * as attendance from "../attendance.js";
import type * as reports from "../reports.js";
import type * as dashboard from "../dashboard.js";
import type * as files from "../files.js";
declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  users: typeof users;
  academics: typeof academics;
  timetable: typeof timetable;
  messages: typeof messages;
  assignments: typeof assignments;
  cbt: typeof cbt;
  attendance: typeof attendance;
  reports: typeof reports;
  dashboard: typeof dashboard;
  files: typeof files;
}>;
export declare const api: FilterApi<typeof fullApi, FunctionReference<any, "public">>;
export declare const internal: FilterApi<typeof fullApi, FunctionReference<any, "internal">>;
