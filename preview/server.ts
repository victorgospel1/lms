// Local preview backend: runs the REAL Convex functions in memory via convex-test and exposes them over HTTP.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { convexTest } from "convex-test";
import { anyApi } from "convex/server";
import { ConvexError } from "convex/values";
import schema from "../convex/schema";
import { seed } from "./seed";

const root = path.resolve(__dirname, "../convex");
const modules: Record<string, () => Promise<unknown>> = {};
const walk = (dir: string) => {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) { if (f.name !== "node_modules") walk(p); }
    else if (/\.(ts|js)$/.test(f.name) && !f.name.endsWith(".d.ts")) modules["../convex/" + path.relative(root, p)] = () => import(p);
  }
};
walk(root);
const t = convexTest(schema, modules as never);
let ready: Promise<unknown> = Promise.resolve();
if (process.env.SEED !== "0") ready = seed(t);

const resolve = (name: string) => name.split(/[.:]/).reduce((o: any, k) => o[k], anyApi as any);
http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  let body = "";
  for await (const c of req) body += c;
  try {
    await ready;
    const { name, args } = JSON.parse(body || "{}");
    const kind = req.url?.slice(1);
    const value = kind === "query" ? await t.query(resolve(name), args) : await t.mutation(resolve(name), args);
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ value: value ?? null }));
  } catch (e) {
    const data = e instanceof ConvexError ? e.data : String((e as Error).message ?? e).slice(0, 300);
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: data }));
  }
}).listen(4000, () => console.log("preview backend on :4000"));
