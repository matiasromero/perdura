import localFont from "next/font/local";

const heading = localFont({
  src: "./schibsted-grotesk.woff2",
  weight: "400 900",
  variable: "--font-heading",
});

const body = localFont({
  src: "./atkinson-hyperlegible-next.woff2",
  weight: "200 800",
  variable: "--font-body",
});

const code = localFont({
  src: "./atkinson-hyperlegible-mono.woff2",
  weight: "200 800",
  variable: "--font-code",
  adjustFontFallback: false,
  fallback: ["ui-monospace", "monospace"],
});

export const fontVariables = `${heading.variable} ${body.variable} ${code.variable}`;
