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
  // The account's session ended by itself, and its copy went with it. What this
  // browser holds is not how far the reader is: every page that would count it
  // says so instead, until someone signs in or goes on without an account.
  expired?: boolean;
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

// The name the reader wrote for the diploma (name.ts), apart from all of the
// above because it never leaves this browser.
export const nameKey = "perdura.diploma";

const empty: Progress = { owner: null, done: {}, pending: [], signingIn: false, expired: false };

let state: State | undefined;
const listeners = new Set<() => void>();

// What this browser held when it refused to keep a change, as it does when its
// storage is full or off. While it holds the same, what this page knows is newer.
let refused: { text?: string | null } | undefined;

// What is stored, as it is: undefined, if storage is off.
function held() {
  try {
    return localStorage.getItem(key);
  } catch {}
}

// What this browser holds now. Another tab may have changed it since this page
// last looked. If it holds something else, what this page knows.
function read(): Progress {
  const known = state?.progress ?? empty;
  const text = held();
  if (refused && text === refused.text) return known;
  try {
    const progress = { ...empty, ...JSON.parse(text!) };
    const { owner, done, pending } = progress;
    const ours = (owner === null || typeof owner === "string") && done instanceof Object && Array.isArray(pending);
    if (!ours) return known;
    // Another tab signed in or out: what this page knew was somebody else's.
    if (owner !== known.owner) refused = undefined;
    if (!refused) return progress;
    // Another tab could write after this one was refused: both count.
    return {
      ...known,
      ...progress,
      done: { ...known.done, ...done },
      pending: [...new Set([...known.pending, ...pending])],
    };
  } catch {
    return known;
  }
}

export const getSnapshot = (): State => (state ??= { progress: read() });

// What the page was drawn with on the server: no progress is known yet.
// Stryker disable next-line ArrowFunction: every reader takes undefined as it takes null, as not known yet.
export const getServerSnapshot = () => null;

export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  // The same functions, so they are added once, however many parts of the page listen.
  window.addEventListener("storage", changedElsewhere);
  window.addEventListener("pageshow", shownAgain);
  // Stryker disable next-line ArrowFunction: a leftover listener changes nothing on screen.
  return () => listeners.delete(listener);
};

function show(next: State) {
  state = next;
  // Read by the header's CSS, as the script of the layout sets it on load.
  if (next.progress.owner) document.documentElement.dataset.account = "in";
  else delete document.documentElement.dataset.account;
  for (const listener of listeners) listener();
}

// Every change starts from what this browser holds at that moment. From what
// this page remembers, it would undo what another tab did.
function update(change: Partial<Progress>, asked: Omit<State, "progress"> = getSnapshot()) {
  const progress = { ...read(), ...change };
  try {
    localStorage.setItem(key, JSON.stringify(progress));
    refused = undefined;
  } catch {
    refused = { text: held() };
  }
  show({ ...asked, progress });
}

// The name goes with the copy of the account it was written beside: whoever uses
// this browser next is somebody else.
function forgetName() {
  try {
    localStorage.removeItem(nameKey);
  } catch {}
}

// Another tab changed what this browser holds; with no key, it cleared it all.
// This page shows it too. Signed out there, signed out here; if someone else
// signed in, the server says who.
function changedElsewhere({ key: changed }: Pick<StorageEvent, "key">) {
  // Stryker disable next-line ConditionalExpression: after any other key, it would find the same. The comment turns off three more, which the tests detect.
  if (changed !== key && changed !== null) return;
  const { account, offline } = getSnapshot();
  const progress = read();
  const same = progress.owner === (account?.id ?? null);
  show({ progress, offline, account: same ? account : progress.owner ? undefined : null });
  if (!same) void sync();
}

// Going back, a browser can show a page as it was left, without loading it
// again. Nothing told it what changed meanwhile: someone may have signed out.
function shownAgain({ persisted }: PageTransitionEvent) {
  // Stryker disable next-line ConditionalExpression: a page just loaded would find the same. The comment turns off one more, which the tests detect.
  if (persisted) changedElsewhere({ key: null });
}

// Asks the server who is signed in, saves what the account is missing, and
// takes the account's lessons. A browser that never signed in has nothing to
// ask, unless `always`. Every part of a page that shows progress asks at once:
// they share one request.
let running: Promise<void> | undefined;
export const sync = (always?: boolean) => (running ??= ask(always).finally(() => (running = undefined)));

async function ask(always?: boolean): Promise<void> {
  const { owner, done, pending, signingIn } = read();
  if (!always && !owner && !signingIn) return;
  try {
    // The answer says that no cache may keep it.
    let response = await fetch("/api/progress");
    if (!response.ok) throw response;
    const answer = await response.json();
    const user: Account | null = answer.user;
    let lessons: { id: string; completedAt: string }[] = answer.lessons;
    // This browser's lessons are its own, or this account's: they join it. The
    // first time all of them, after that the ones it has not saved. Another
    // account's copy gives nothing.
    const mine = owner === null || owner === user?.id;
    // Stryker disable next-line ArrayDeclaration: the server leaves out a lesson it does not have.
    const send = user && mine ? (owner ? pending : Object.keys(done)) : [];
    if (send.length) {
      response = await fetch("/api/progress", {
        method: "POST",
        body: JSON.stringify({ lessons: send.map((id) => ({ id, completedAt: done[id] })) }),
      });
      // An answer without lessons, such as a 503, throws below.
      ({ lessons } = await response.json());
    }
    const now = read();
    // Someone signed in or out meanwhile, here or in another tab: this answer is old.
    if (now.owner !== owner || (signingIn && !now.signingIn)) return await ask(always);
    if (owner && owner !== user?.id) forgetName();
    // Another tab may be at Google now: its mark stays, until a page that always
    // asks, as the one Google sends back to when it says no, finds no account.
    // Nobody signed out here, or the owner would be gone: the session expired.
    if (!user) return signedOut(!always && now.signingIn, !!owner || now.expired);
    const saved: Progress["done"] = Object.fromEntries(lessons.map(({ id, completedAt }) => [id, completedAt]));
    // A lesson completed while this was on its way is kept, and saved the next
    // time. One that was sent and not saved is one the site no longer has.
    const kept = mine ? { ...now.done, ...saved } : saved;
    for (const id of send) if (!saved[id]) delete kept[id];
    // An answer older than the last change may lack a lesson already saved: only
    // what was waiting still waits.
    const waiting = owner ? now.pending : Object.keys(kept);
    update(
      { ...empty, owner: user.id, done: kept, pending: waiting.filter((id) => kept[id] && !saved[id]) },
      { account: user },
    );
  } catch {
    // What failed was about whoever was signed in then, as above.
    if (read().owner !== owner) return ask(always);
    // The change stays in this browser until it can be saved.
    show({ ...getSnapshot(), offline: true });
  }
}

export async function complete(id: string) {
  const { owner, done, pending } = read();
  update({
    done: { ...done, [id]: new Date().toISOString() },
    pending: owner ? [...pending, id] : pending,
  });
  // A request already on its way does not carry this lesson: the next one does.
  await running;
  return sync();
}

export const dismiss = () => update({ dismissed: true });

// Whoever does not want the account whose session expired, or is somebody else.
export const goOn = () => update({ expired: false });

// Leaves for Google, and comes back to `back`; to `failed`, if it goes wrong.
// Returns only if Google could not be reached.
export async function signIn(back: string, failed: string) {
  update({ signingIn: true });
  try {
    const response = await fetch("/api/auth/sign-in/social", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider: "google", callbackURL: back, errorCallbackURL: failed }),
    });
    if (!response.ok) throw response;
    location.assign((await response.json()).url);
  } catch {
    update({ signingIn: false });
    // Google could not be reached.
    throw new Error();
  }
}

// Signed out here, or nobody is signed in any more. The account's copy goes, but
// not what the account never got: that is this browser's again.
function signedOut(signingIn = false, expired = false) {
  const { owner, done, pending } = read();
  const left = owner ? pending : Object.keys(done);
  update(
    { ...empty, signingIn, expired, done: Object.fromEntries(left.map((id) => [id, done[id]])) },
    { account: null },
  );
}

// The device may be shared: signing out, or deleting the account, also clears
// the account's copy in this browser, and the name on the diploma.
async function leave(request: Promise<Response>, clear: () => void) {
  if (!(await request).ok) throw new Error();
  forgetName();
  clear();
}

export const signOut = () =>
  leave(
    fetch("/api/auth/sign-out", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    }),
    signedOut,
  );

// Here, not even what the account never got stays.
export const deleteAccount = () =>
  leave(
    fetch("/api/account", { method: "DELETE" }),
    // Stryker disable next-line ObjectLiteral: the page says that it is deleted, and any other asks again.
    () => update(empty, { account: null }),
  );

// The lessons of the path that are completed, in its order. Every page counts
// them here: a lesson the site no longer has does not count, nor one whose
// date cannot be read.
export const completed = <Lesson extends { id: string }>(lessons: Lesson[], done: Progress["done"]) =>
  lessons.filter(({ id }) => !Number.isNaN(Date.parse(done[id])));

// The same ones, the last one completed first.
export const latest = <Lesson extends { id: string }>(lessons: Lesson[], done: Progress["done"]) =>
  completed(lessons, done)
    .reverse()
    .sort((a, b) => Date.parse(done[b.id]) - Date.parse(done[a.id]));

// The first lesson of the path to complete: none, once all of them are.
export const nextLesson = <Lesson extends { id: string }>(lessons: Lesson[], done: Progress["done"]) => {
  const saved = completed(lessons, done);
  return lessons.find((lesson) => !saved.includes(lesson));
};

// Someone is signed in, or is just back from Google, and the server has not
// said who.
export const asking = ({ progress: { owner, signingIn }, account, offline }: State) =>
  Boolean((owner || signingIn) && account === undefined && !offline);

// Where the progress shown is kept, as the page says it. What the browser
// refused is nowhere but in the page, unless the account has it.
export const where = ({ progress: { owner, pending } }: State) =>
  owner && !pending.length ? "account" : refused ? "nowhere" : owner ? "waiting" : "browser";
