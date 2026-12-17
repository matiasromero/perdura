// Saves the histories the lesson shows, a few seconds after client.ts: what
// each Event says, without the times, the Ids and the name of the machine.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const output = new URL('../../src/content/histories/', import.meta.url);
mkdirSync(output, { recursive: true });

// "EVENT_TYPE_TIMER_STARTED" is "TimerStarted" everywhere else.
const nameOf = (eventType: string) =>
  eventType
    .replace('EVENT_TYPE', '')
    .toLowerCase()
    .replace(/_(\w)/g, (_, letter) => letter.toUpperCase());

for (const device of ['laptop', 'phone', 'tablet', 'console']) {
  const command = ['workflow', 'show', '--workflow-id', `repair-${device}`, '--output', 'json'];
  // The CLI's JSON, as it comes: each kind of Event has its own attributes.
  const { events }: { events: Record<string, any>[] } = JSON.parse(
    execFileSync(process.env.TEMPORAL_CLI ?? 'temporal', command, { encoding: 'utf8' }),
  );
  const about = events.map((event) => event[Object.keys(event).find((key) => key.endsWith('Attributes'))!]);
  const rows = events.map(({ eventId, eventType }, index) => {
    const { activityType, scheduledEventId, attempt, input, result, failure, startToFireTimeout } =
      about[index];
    const data = (input ?? result)?.payloads?.[0].data;
    return JSON.stringify({
      id: Number(eventId),
      type: nameOf(eventType),
      activity: (activityType ?? about[scheduledEventId - 1]?.activityType)?.name,
      // Other Events have attempts too, and here they are all the first.
      attempt: scheduledEventId && !result && !failure ? attempt : undefined,
      value: data && JSON.parse(Buffer.from(data, 'base64').toString()),
      failure: (failure?.cause ?? failure)?.message,
      wait: startToFireTimeout && `${parseInt(startToFireTimeout) / 86_400} days`,
    });
  });
  writeFileSync(new URL(`${device}.json`, output), `[\n  ${rows.join(',\n  ')}\n]\n`);
}
