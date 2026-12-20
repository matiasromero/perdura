import { version } from "../package.json";

export { version };

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const siteUrl = productionHost
  ? // Stryker disable next-line all: only set on Vercel. Checked with BASE_URL.
    `https://${productionHost}`
  : "http://localhost:3000";

export const repositoryUrl = "https://github.com/matiasromero/perdura";

// A new issue about a page of the site: its title names the page, and its body
// holds the page's address, then an empty line where the reader starts to write.
// `path` starts with the language, as in "/es/learn/retries/".
export const issueUrl = (title: string, path: string) =>
  `${repositoryUrl}/issues/new?title=${encodeURIComponent(`${title}: `)}&body=${encodeURIComponent(
    `${siteUrl}${path}\n\n`,
  )}`;
