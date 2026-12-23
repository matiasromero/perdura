# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated, with one constraint from the owner: user accounts through Google and progress stored per user. Chosen: Next.js 16 (App Router), MDX, Better Auth, Neon Postgres, Drizzle, deployed on Vercel. Reasons in [PRD.md](PRD.md), section 8.

## Users

Backend developers who do not know Temporal yet but already work with APIs, queues or cron. They want to decide whether Temporal fits their problem, and then use it well in production. They read in Spanish or English; most of the Spanish readers are in Argentina.

## Product Purpose

Perdura teaches Temporal.io from zero to production through short lessons, a simulator and runnable TypeScript examples. It succeeds when a reader can explain where state lives after a crash, what runs again, and why Activities must be idempotent.

## Positioning

The reader chooses when the Worker dies, predicts what happens and checks it against an Event History recorded from a real Temporal server. One ordered path and one example system, free, in Spanish and English.

## Operating Context

- Readers move between the site, their editor, a local Temporal server and the official documentation.
- Many arrive from a search engine in the middle of the path.
- The example system is Taller, a device repair service that grows with the path.

## Capabilities and Constraints

- First release: the full path of 35 lessons, in both languages.
- Spanish (Rioplatense, "vos") and English launch together. Temporal terms and all code identifiers stay in English. The words of the Spanish side are in [docs/estilo.md](docs/estilo.md).
- TypeScript examples only, tested against a stated SDK version.
- Everything is readable without an account. Signing in with Google is optional and syncs progress.
- Completing the 35 lessons gives a diploma with the reader's name and a generated signature. It says that the training was completed, and that it has no legal or academic validity.
- Lessons link to the official documentation for detail; the site does not replace it.
- Out of scope for the first release: code execution in the browser, AI tutor, comments, certifications, other SDKs.

## Brand Commitments

- Name: Perdura.
- Visual constraints set by the owner: modern, unique, light colours with dark blue, clear and legible typography, simple and intuitive.
- The owner chose direction C, "La línea", in [docs/research/04-direccion-visual.md](docs/research/04-direccion-visual.md).
- Independent project. It must not look official or use Temporal's logo, colours or typefaces, and it says so visibly.

## Evidence on Hand

- Research with sources in [docs/research/](docs/research/).
- No users, testimonials, usage data or measured learning times exist yet. Do not invent them.

## Product Principles

1. One idea per lesson, and the failure comes before the feature.
2. The reader acts and predicts before reading the answer.
3. Never show something Temporal does not do. Histories are recorded, not invented.
4. Say what is unfinished, unstable or unverified.
5. Reading never depends on an account.

## Accessibility & Inclusion

WCAG 2.2 AA in both languages. The simulator works with a keyboard and a screen reader, has a text version, and respects reduced motion. State is never shown by colour alone.
