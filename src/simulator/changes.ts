import type { Frame, RecordedEvent } from "./scenario";

// Events that only matter to the service. Shown on request.
const internal = /WorkflowTask(?!Failed)|ActivityTaskStarted/;

// An attempt after one that failed. A failure alone, like a Workflow Task that
// failed, is not a retry.
export const retry = (event: RecordedEvent) =>
  Boolean(event.attempt && (event.failure || event.retried));

// What the history shows until all of it is asked for. A later attempt is the
// only trace of a retry: it stays in sight.
export const inSight = (event: RecordedEvent) => !internal.test(event.type) || retry(event);

const attempt = ({ pending }: Frame) => `${pending?.activity} ${pending?.attempt}`;

// What a step did to the history, against the one before it. It is the same
// after a press, going back, from a link, in the other language and with no
// motion: only the motion knows how the step was reached. Step 0 changed nothing.
export const changes = (rows: RecordedEvent[], before: Frame | undefined, frame: Frame) =>
  before && {
    // The Events that arrived, among those in sight.
    saved: rows.map(({ id }) => id).filter((id) => id > before.saved),
    // The attempt in progress is another one, or the same in another state: no
    // two steps in a row show it as it was.
    pending: attempt(before) === attempt(frame) ? ("updated" as const) : ("new" as const),
  };
