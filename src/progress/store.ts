// The reader's progress, kept in this browser and, once signed in, in the
// account, which is then the source of truth. Pages are static: this runs in
// the browser after a page is shown, and a page never waits for it.

export type Account = { id: string; name: string; email: string; image: string | null };

export type Progress = {
  // The account this copy belongs to, or null: the browser's own progress.
  owner: string | null;
  // When each lesson was completed, by its id.
  done: Record<string, string>;
  // Completed here and not yet saved in the account.
  pending: string[];
  // Gone to Google to sign in: the way back joins this browser's lessons to the account.
  signingIn?: boolean;
  // The invitation to sign in was closed for good.
  dismissed?: boolean;
};

export type State = {
  progress: Progress;
  // Unknown until the server answers: the account, or null when no one is signed in.
  account?: Account | null;
  // The server did not answer.
  offline?: boolean;
};

// The layout's first script reads this key too, to show the header's link to
// the account before the page is drawn.
export const key = "perdura.progress";

const empty: Progress = { owner: null, done: {}, pending: [] };

let state: State | undefined;
const listeners = new Set<() => void>();

export const getSnapshot = (): State => {
  if (!state) {
    let progress = empty;
    // Storage may be off, or hold something else.
    try {
      progress = { ...empty, ...JSON.parse(localStorage.getItem(key)!) };
    } catch {}
    state = { progress };
  }
  return state;
};

// What the page was drawn with on the server: no progress is known yet.
// Stryker disable next-line ArrowFunction: every reader takes undefined as it takes null, as not known yet.
export const getServerSnapshot = () => null;

export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  // Stryker disable next-line ArrowFunction: a leftover listener changes nothing on screen.
  return () => listeners.delete(listener);
};

function update(next: State) {
  state = next;
  try {
    localStorage.setItem(key, JSON.stringify(next.progress));
  } catch {}
  // Read by the header's CSS, as the script of the layout sets it on load.
  if (next.progress.owner) document.documentElement.dataset.account = "in";
  else delete document.documentElement.dataset.account;
  for (const listener of listeners) listener();
}

const progressOf = (owner: string | null, done: Progress["done"], pending: string[] = []) => ({
  ...getSnapshot().progress,
  owner,
  done,
  pending,
  signingIn: false,
});

// Asks the server who is signed in, saves what the account is missing, and
// takes the account's lessons. A browser that never signed in has nothing to
// ask, unless `always`. Every part of a page that shows progress asks at once:
// they share one request.
let running: Promise<void> | undefined;
export const sync = (always?: boolean) => (running ??= ask(always).finally(() => (running = undefined)));

async function ask(always?: boolean) {
  const { progress } = getSnapshot();
  if (!always && !progress.owner && !progress.signingIn) return;
  try {
    // The answer says that no cache may keep it.
    let response = await fetch("/api/progress");
    if (!response.ok) throw response;
    const answer = await response.json();
    const user: Account | null = answer.user;
    let lessons: { id: string; completedAt: string }[] = answer.lessons;
    if (!user) {
      // Signed out, here or somewhere else. The account's copy goes, but not
      // what it never got: that is this browser's again.
      const { done, pending } = getSnapshot().progress;
      const left = progress.owner ? pending : Object.keys(done);
      update({ progress: progressOf(null, Object.fromEntries(left.map((id) => [id, done[id]]))), account: null });
      return;
    }
    // This browser's lessons are its own, or this account's: they join it. The
    // first time all of them, after that the ones it has not saved. Another
    // account's copy gives nothing.
    const mine = progress.owner === null || progress.owner === user.id;
    // Stryker disable next-line ArrayDeclaration: the server leaves out a lesson it does not have.
    const send = mine ? (progress.owner ? progress.pending : Object.keys(progress.done)) : [];
    if (send.length) {
      response = await fetch("/api/progress", {
        method: "POST",
        body: JSON.stringify({ lessons: send.map((id) => ({ id, completedAt: progress.done[id] })) }),
      });
      // An answer without lessons, such as a 503, throws below.
      ({ lessons } = await response.json());
    }
    const saved: Progress["done"] = Object.fromEntries(lessons.map(({ id, completedAt }) => [id, completedAt]));
    // A lesson completed while this was on its way is kept, and saved the next time.
    const done = mine ? { ...getSnapshot().progress.done, ...saved } : saved;
    update({
      progress: progressOf(user.id, done, Object.keys(done).filter((id) => !saved[id])),
      account: user,
    });
  } catch {
    // The change stays in this browser until it can be saved.
    update({ ...getSnapshot(), offline: true });
  }
}

export async function complete(id: string) {
  const { progress } = getSnapshot();
  update({
    ...getSnapshot(),
    progress: {
      ...progress,
      done: { ...progress.done, [id]: new Date().toISOString() },
      pending: progress.owner ? [...progress.pending, id] : progress.pending,
    },
  });
  // A request already on its way does not carry this lesson: the next one does.
  await running;
  return sync();
}

export function dismiss() {
  update({ ...getSnapshot(), progress: { ...getSnapshot().progress, dismissed: true } });
}

// Leaves for Google, and comes back to `back`; to `failed`, if it goes wrong.
// Returns only if Google could not be reached.
export async function signIn(back: string, failed: string) {
  update({ ...getSnapshot(), progress: { ...getSnapshot().progress, signingIn: true } });
  try {
    const response = await fetch("/api/auth/sign-in/social", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider: "google", callbackURL: back, errorCallbackURL: failed }),
    });
    if (!response.ok) throw response;
    location.assign((await response.json()).url);
  } catch {
    update({ ...getSnapshot(), progress: { ...getSnapshot().progress, signingIn: false } });
    // Google could not be reached.
    throw new Error();
  }
}

// The device may be shared: signing out, or deleting the account, also clears
// the account's copy in this browser.
async function leave(request: Promise<Response>) {
  if (!(await request).ok) throw new Error();
  update({ progress: progressOf(null, {}), account: null });
}

export const signOut = () =>
  leave(
    fetch("/api/auth/sign-out", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    }),
  );

export const deleteAccount = () => leave(fetch("/api/account", { method: "DELETE" }));

// The first lesson of the path not completed yet.
export const nextLesson = <Lesson extends { id: string }>(lessons: Lesson[], done: Progress["done"]) =>
  lessons.find(({ id }) => !done[id]);

// Where the progress shown is kept, as the page says it.
export const where = ({ progress }: State) =>
  !progress.owner ? "browser" : progress.pending.length ? "waiting" : "account";
