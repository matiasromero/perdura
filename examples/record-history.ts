// Saves the Event History of a Workflow, for a lesson to show it with
// <EventHistory of="<lesson-slug>/<name>" />. One line per Event, with what it
// says and without the times, the Run Ids, the name of the machine or the name
// of who recorded it.
//
//   node examples/record-history.ts <workflow-id> <lesson-slug>/<name> [--run-id <id>] [--scale <n>]
//
// It asks the Temporal CLI: TEMPORAL_CLI names the binary, and the CLI reads
// TEMPORAL_ADDRESS and TEMPORAL_NAMESPACE by itself. --scale multiplies the
// waits, for a history recorded with a shorter clock, like the one in
// examples/replay-and-determinism/short-timers.ts.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { parseArgs } from 'node:util';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { 'run-id': { type: 'string' }, scale: { type: 'string', default: '1' } },
});
const [workflowId, file] = positionals;
const scale = Number(values.scale);
if (!workflowId || !/^[\w-]+\/[\w-]+$/.test(file ?? '') || !(scale > 0)) {
  console.error(
    'Usage: node examples/record-history.ts <workflow-id> <lesson-slug>/<name> [--run-id <id>] [--scale <n>]',
  );
  process.exit(1);
}

const command = ['workflow', 'show', '--workflow-id', workflowId, '--output', 'json'];
if (values['run-id']) command.push('--run-id', values['run-id']);
const { events } = JSON.parse(
  execFileSync(process.env.TEMPORAL_CLI ?? 'temporal', command, {
    encoding: 'utf8',
    maxBuffer: 1 << 30,
  }),
);

// "EVENT_TYPE_TIMER_STARTED" is "TimerStarted", as the docs and the SDKs say.
const pascal = (name: string) =>
  name.toLowerCase().replace(/(?:^|_)(\w)/g, (_, letter: string) => letter.toUpperCase());

// A payload is base64 of what the SDK wrote. Text and numbers are shown as
// they are, anything else as JSON. Nothing, when the code returned nothing.
type Payload = { metadata?: { encoding?: string }; data?: string };
const decode = (base64: string) => Buffer.from(base64, 'base64').toString();
function valueOf(payload?: Payload) {
  if (!payload?.data || !decode(payload.metadata?.encoding ?? '').startsWith('json/')) return;
  const value = JSON.parse(decode(payload.data));
  // The service names the Run Id that took the place of a terminated execution.
  if (typeof value === 'string') return value.replace(/ runID: [\w-]+$/, ' run');
  return typeof value === 'number' ? value : JSON.stringify(value);
}
// Most fields hold a list of payloads. Nexus holds one.
type Payloads = { payloads?: Payload[] } & Payload;
const all = (payloads?: Payloads) => payloads?.payloads ?? (payloads?.metadata ? [payloads] : []);
// Several arguments are shown as the call writes them: 18, 120.
function shown(payloads?: Payloads) {
  const values = all(payloads).map(valueOf);
  return values.length > 1 ? values.join(', ') : values[0];
}

// "TIMEOUT_TYPE_START_TO_CLOSE" is the option that ran out: startToCloseTimeout.
const optionOf = (timeoutType: string) =>
  pascal(timeoutType.replace('TIMEOUT_TYPE_', '')).replace(/^\w/, (letter) => letter.toLowerCase()) +
  'Timeout';

// A failure wraps what caused it. The message worth showing is the innermost
// one that the code threw, and a timeout says which option ran out.
type Failure = {
  message: string;
  cause?: Failure;
  applicationFailureInfo?: object;
  timeoutFailureInfo?: { timeoutType: string };
};
// The CLI signs the reason of a Reset with who ran it: "<user name>: <reason>".
const me = `${userInfo().username}: `;
const unsigned = (message: string) =>
  message.startsWith(me) ? `user: ${message.slice(me.length)}` : message;
function failureOf(failure?: Failure) {
  let message: string | undefined;
  let timeout: string | undefined;
  for (let current = failure; current; current = current.cause) {
    // The service writes the message of a timeout: the option already says it.
    if (current.timeoutFailureInfo) timeout = optionOf(current.timeoutFailureInfo.timeoutType);
    else if (current.applicationFailureInfo || !current.cause) message = unsigned(current.message);
  }
  return { failure: message, timeout };
}

// "172800s" is "2 days", as the code would write it for sleep().
const units = [
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
  ['second', 1_000],
  ['millisecond', 1],
] as const;
function waitOf(duration: string) {
  const ms = Math.round(parseFloat(duration) * 1000 * scale);
  const [unit, size] = units.find(([, size]) => ms % size === 0)!;
  const count = ms / size;
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

// What starts, closes or cancels a step names the Event that opened it.
const openerOf = (about: Record<string, string>) =>
  Number(
    about.scheduledEventId ?? about.initiatedEventId ?? about.acceptedEventId ?? about.startedEventId,
  ) || undefined;

type Row = { id: number; type: string; name?: string; wait?: string; [key: string]: unknown };
const rows = new Map<number, Row>();
for (const event of events) {
  const type = pascal(event.eventType.replace('EVENT_TYPE_', ''));
  const about = event[Object.keys(event).find((key) => key.endsWith('Attributes'))!] ?? {};
  // The Workflow Task is the Worker's turn, and it opens nothing a lesson shows.
  const opener = type.startsWith('WorkflowTask') ? undefined : openerOf(about);
  const [searchAttribute, searchValue] =
    type === 'UpsertWorkflowSearchAttributes'
      ? Object.entries<Payload>(about.searchAttributes.indexedFields)[0]
      : [];
  // The SDK marks a patch with its id, and a Local Activity with its type.
  const markerData = all(about.details?.['patch-data'] ?? about.details?.data)[0]?.data;
  const marker = markerData ? JSON.parse(decode(markerData)) : {};
  const opened = opener ? rows.get(opener) : undefined;
  const id = Number(event.eventId);
  rows.set(id, {
    id,
    type,
    name:
      about.activityType?.name ??
      (type.includes('Child') ? about.workflowType.name : undefined) ??
      about.signalName ??
      about.operation ??
      (about.acceptedRequest ?? about.rejectedRequest ?? about.request)?.input?.name ??
      marker.id ??
      marker.activity_type ??
      about.markerName ??
      searchAttribute ??
      opened?.name ??
      about.workflowExecution?.workflowId,
    value: shown(
      about.input ??
        about.result ??
        about.details?.result ??
        about.details ??
        about.acceptedRequest?.input.args ??
        about.outcome?.success ??
        searchValue,
    ),
    ...failureOf(about.failure ?? about.outcome?.failure),
    // A Workflow Task says it without a failure.
    ...(about.timeoutType && { timeout: optionOf(about.timeoutType) }),
    // ActivityTaskStarted is written when the Activity closes, with the number
    // of its last attempt. The failed ones are not Events.
    attempt: about.scheduledEventId && !about.result && !about.failure ? about.attempt : undefined,
    wait: about.startToFireTimeout ? waitOf(about.startToFireTimeout) : opened?.wait,
    opener,
  });
}

const output = new URL(`../src/content/histories/${file}.json`, import.meta.url);
mkdirSync(new URL('.', output), { recursive: true });
const lines = [...rows.values()].map((row) => JSON.stringify(row));
writeFileSync(output, `[\n  ${lines.join(',\n  ')}\n]\n`);
console.log(`${events.length} Events in src/content/histories/${file}.json`);
