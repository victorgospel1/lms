/** @type {import('next').NextConfig} */
const config = { reactStrictMode: true };
if (process.env.PREVIEW) {
  // Preview builds swap the Convex client for a shim that talks to the in-memory test backend.
  config.turbopack = { resolveAlias: { "convex/react": "./src/preview/convex-react.tsx" } };
}
export default config;
