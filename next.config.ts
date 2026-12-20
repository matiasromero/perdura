import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { resolve } from "node:path";

const mutation = process.env.MUTATION === "1";

const nextConfig: NextConfig = {
  trailingSlash: true,
  // Mutated code does not type-check. `pnpm typecheck` covers the real one.
  typescript: { ignoreBuildErrors: mutation },
  // Mutation tests build a copy that lives two folders below node_modules.
  turbopack: { root: mutation ? resolve("../..") : undefined },
  async redirects() {
    return [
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
