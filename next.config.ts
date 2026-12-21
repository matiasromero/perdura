import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { resolve } from "node:path";

const mutation = process.env.MUTATION === "1";

const nextConfig: NextConfig = {
  trailingSlash: true,
  // Next.js would add a slash to every address, Google's callback among
  // them: /api/auth/callback/google must answer as it is, the way it is
  // registered with Google. The first two redirects below are Next.js's own,
  // without the API.
  skipTrailingSlashRedirect: true,
  // The test database, PGlite, loads its own files at run time. Vercel never
  // runs it (src/db/index.ts): its files stay out of the deployment.
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingExcludes: { "*": ["node_modules/@electric-sql/pglite/**"] },
  // Mutated code does not type-check. `pnpm typecheck` covers the real one.
  typescript: { ignoreBuildErrors: mutation },
  // Mutation tests build a copy that lives two folders below node_modules.
  turbopack: { root: mutation ? resolve("../..") : undefined },
  async redirects() {
    return [
      // An address of a file loses its slash; any other page gets one. Next.js
      // matches these with or without a final slash: the last part of a page
      // must not be followed by one, or a page would redirect to itself.
      {
        source: "/:file((?!\\.well-known(?:/.*)?)(?:[^/]+/)*[^/]+\\.\\w+)/",
        destination: "/:file",
        permanent: true,
      },
      {
        source: "/:page((?!\\.well-known(?:/.*)?|api/)(?:[^/]+/)*[^/\\.]+(?!/))",
        destination: "/:page/",
        permanent: true,
      },
      {
        source: "/",
        // Spanish when "es" comes before any "en" in Accept-Language.
        has: [
          {
            type: "header",
            key: "accept-language",
            value: "(?:(?!\\ben\\b).)*\\bes\\b.*",
          },
        ],
        destination: "/es/",
        permanent: false,
      },
      { source: "/", destination: "/en/", permanent: false },
    ];
  },
  // Pagefind names these files by a hash of their content: a new index has new
  // names, so a browser can keep each one for a year. pagefind-entry.json,
  // pagefind.js, its worker and the wasm files keep their names from one
  // release to the next, and keep the default of public/: asked again each time.
  async headers() {
    const immutable = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    return [
      ...["index", "fragment", "filter"].map((kind) => ({
        source: `/pagefind/${kind}/:file([a-z]+_[0-9a-f]+\\.pf_${kind})`,
        headers: immutable,
      })),
      { source: "/pagefind/:file(pagefind\\.[a-z]+_[0-9a-f]+\\.pf_meta)", headers: immutable },
    ];
  },
};

export default createMDX()(nextConfig);
