import type { Frame, RecordedEvent } from "./scenario";

// Events that only matter to the service. Shown on request.
const internal = /WorkflowTask(?!Failed)|ActivityTaskStarted/;

// What the history shows at a step, until all of it is asked for. The attempt after
// one that failed is the only Event that tells it: it stays in sight.
export const rowsOf = (history: RecordedEvent[], { saved }: Frame, all = false) =>
  history
    .slice(0, saved)
    .filter(({ type, failure, retried }) => all || !internal.test(type) || failure || retried);

// The Events that a step brought, among those in sight, against the step before
// it. They are the same after a press, going back, from a link, in the other
// language and with no motion: only the motion knows how the step was reached.
// Step 0 brought nothing.
export const arrived = (rows: RecordedEvent[], before: Frame | undefined) =>
  before && rows.map(({ id }) => id).filter((id) => id > before.saved);
