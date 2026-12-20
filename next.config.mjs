import path from "node:path";
import { fileURLToPath } from "node:url";

// "npm run dev" and "npm run build" use the webpack bundler (stable on Windows).
// Pin the project root so a stray package-lock.json in a parent folder is never picked up.
const root = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const config = { reactStrictMode: true, turbopack: { root } };
if (process.env.PREVIEW) {
  // Test-only: swap the Convex client for a shim that talks to the in-memory test backend.
  const shim = path.join(root, "src/preview/convex-react.tsx");
  config.turbopack = { root, resolveAlias: { "convex/react": "./src/preview/convex-react.tsx" } };
  config.webpack = (c) => { c.resolve.alias = { ...c.resolve.alias, "convex/react": shim }; return c; };
}
export default config;
