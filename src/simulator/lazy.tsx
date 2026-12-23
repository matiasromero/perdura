"use client";

import dynamic from "next/dynamic";

// Every lesson is one page to the bundler, so what one of them imports, all of
// them download. Each simulator comes in a file of its own, and only a lesson
// that shows it asks for it. The server still draws it: it reads without
// JavaScript, as before.
export const CrashSimulator = dynamic(() => import("./crash").then((file) => file.CrashSimulator));
export const ChangeSimulator = dynamic(() =>
  import("./change").then((file) => file.ChangeSimulator),
);
export const LostAnswerSimulator = dynamic(() =>
  import("./lost-answer").then((file) => file.LostAnswerSimulator),
);
export const SagaSimulator = dynamic(() => import("./saga").then((file) => file.SagaSimulator));
export const ReplayTestSimulator = dynamic(() =>
  import("./replay-test").then((file) => file.ReplayTestSimulator),
);
