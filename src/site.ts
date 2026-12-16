import { version } from "../package.json";

export { version };

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const siteUrl = productionHost
  ? // Stryker disable next-line all: only set on Vercel. Checked with BASE_URL.
    `https://${productionHost}`
  : "http://localhost:3000";

export const repositoryUrl = "https://github.com/matiasromero/perdura";
