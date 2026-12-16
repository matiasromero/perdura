import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: true,
  experimental: {
    // The root layout lives under [lang], so unmatched URLs need their own document.
    globalNotFound: true,
  },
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
