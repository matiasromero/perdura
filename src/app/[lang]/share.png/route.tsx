import { ImageResponse } from "next/og";
import { dictionaries, locales, type Locale } from "@/i18n";

// One picture per language, made while the site builds. Any other is a 404.
// Stryker disable next-line all: Next.js reads this value without running the code.
export const dynamicParams = false;

// Stryker disable next-line all: mutation tests skip prerendering, the only user of this.
export const generateStaticParams = () => locales.map((lang) => ({ lang }));

// The picture a link to the site shows where it is pasted, one per language, at
// the 1200 × 630 px that ImageResponse makes by default: the home page's line,
// with the headline above it and the site's title below, in the colours of
// globals.css (the page, its text and the dark blue). ImageResponse reads only
// ttf, otf and woff fonts, and the site's are woff2: it draws with its own font.
//
// A route of its own, as the guide does where the opengraph-image file cannot
// serve. That file, in [lang], would put its picture on the home page over the
// layout's: at an address that ends in ?<hash>, which trailingSlash redirects,
// and without its size or its words. Only an `openGraph` of the home page's own
// would keep it away. This address looks like a file, so it is not redirected,
// and every page names it in metadata.ts.
export async function GET(_request: Request, { params }: RouteContext<"/[lang]/share.png">) {
  const { headline, title } = dictionaries[(await params).lang as Locale];
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: "0 80px",
        background: "#f5fafd",
        color: "#04295c",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          height: 400,
          paddingBottom: 48,
          fontSize: 84,
          lineHeight: 1.1,
        }}
      >
        {headline.map((sentence) => (
          <div key={sentence}>{sentence}</div>
        ))}
      </div>
      <div style={{ paddingTop: 44, borderTop: "6px solid #04295c", color: "#091c38", fontSize: 44 }}>
        {title}
      </div>
    </div>,
  );
}
