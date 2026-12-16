import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: true,
  // Mutated code does not type-check. `pnpm typecheck` covers the real one.
  // Stryker disable next-line all
  typescript: { ignoreBuildErrors: process.env.MUTATION === "1" },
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

export default nextConfig;
