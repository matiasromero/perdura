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
};

export default createMDX()(nextConfig);
