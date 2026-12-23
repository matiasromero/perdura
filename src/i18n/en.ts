import type { Dictionary } from "./es";

export const en: Dictionary = {
  languageName: "English",
  languageNav: "Language",
  mainNav: "Main",
  skip: "Skip to content",
  title: "Perdura: learn Temporal from zero to production",
  description:
    "An independent site for learning Temporal.io in English and Spanish, with TypeScript examples you can break.",
  headline: ["The process dies.", "The work goes on."],
  home: {
    lead: "Temporal (temporal.io) is an open-source platform that saves each step of your code outside the process. If the process dies, another one carries on from the last saved step.",
    site: "Learn it here by doing, from zero to production: you choose what to break in simulators and examples, and watch what happens. Free, in English and Spanish.",
    start: "Start: {title}",
    simulator: {
      predictions: {
        home: {
          ask: "If you kill the process now, will another quote be created?",
          answers: [
            {
              say: "Yes",
              verdict:
                "You said yes. No new one is created: it was already saved, outside the process.",
            },
            {
              say: "No",
              verdict:
                "You said no, and you were right: the result was already saved, outside the process.",
            },
          ],
        },
      },
      actions: {
        kill: {
          label: "Kill the process",
          hint: "The process stops running the code and loses its memory.",
        },
        start: {
          label: "Start another process, 3\u00a0days later",
          hint: "The new process asks Temporal for the pending work.",
        },
        explain: {
          label: "See the whole simulator",
          hint: "Kill it at another moment: sometimes a step does run again.",
        },
      },
      stories: {
        home: [
          {
            did: "A repair workshop created a quote and now waits.",
            changed: [
              "Code: it creates the quote, waits 3 days and reminds the customer.",
              "Worker: process A is on line 2, the wait.",
              "History: it already has the quote, in Event 7.",
            ],
          },
          {
            did: "You killed the process.",
            changed: [
              "Worker: A died on line 2, the wait.",
              "Memory: quote = 'quote-17' is lost.",
              "History: no change.",
            ],
            why: "The history is in Temporal, not in the process.",
          },
          {
            did: "3 days went by and another process started.",
            changed: [
              "Code: Worker B starts from line 1, createQuote.",
              "History: new Event 12. Event 7 is being read.",
              "Memory: quote = 'quote-17', again.",
            ],
            why: "No new quote is created: the result was already saved.",
          },
          {
            did: "The code reached the wait.",
            changed: [
              "Code: line 2, the wait, is read from the history.",
              "History: Event 12 is being read.",
            ],
            why: "No new wait starts. Running the code again, reading what was saved, is called replay.",
          },
          {
            did: "The code reached remindCustomer.",
            changed: [
              "Code: Worker B runs line 3, remindCustomer.",
              "History: new Event 16, “A reminder was requested”.",
            ],
            why: "It was not in the history: it is new work.",
          },
        ],
      },
      historyTitle: "History: the steps Temporal saved",
      note: "Temporal keeps this history outside your process, which it calls a Worker. It was recorded on a real server, with time compressed.",
      transcript: "Read the simulation as text, with its ending",
    },
    compare: {
      title: "Your queue and a cron job, or three lines",
      lead: "The same repair, written both ways.",
      usual: "With a queue and a cron job",
      steps: [
        { by: "Queue job", text: "Creates the quote.", note: "status = 'quoted'" },
        {
          by: "Cron job, every hour",
          text: "Looks for quotes that are already three days old.",
          note: "reads status and quotedAt",
        },
        { by: "Another queue job", text: "Reminds the customer.", note: "status = 'reminded'" },
      ],
      usualDies:
        "If the process dies between creating the quote and noting it, the queue retries the whole job and creates a second quote.",
      temporal: "With Temporal",
      temporalDies:
        "If the process dies, another Worker carries on from the last saved step. A step that is already in the history does not run again.",
      cost: "In exchange, Temporal needs its own service, which you run or pay for in Temporal Cloud, and Workers that someone deploys and watches. It is not always worth it: {lesson}.",
    },
    course: {
      title: "One path, from zero to production",
      facts:
        "Free, with no account, in English and Spanish. At the end, {diploma}. The histories you see were recorded on a real Temporal server, and the code of {count} of the {total} lessons was tested with the TypeScript SDK {sdk} and Temporal Server {server}.",
      diploma: "a diploma with your name",
      levels: "{count} levels, in order",
      stages: "{count} stages in each lesson",
      about: {
        idea: "The problem, before the tool.",
        practice: "You predict what happens, then check it.",
        explanation: "Why it happened, and what to watch in production.",
        recap: "Questions to check yourself, and what to take away.",
      },
    },
    begin: "Start with what you already know",
  },
  path: "Path",
  // The other sections of the header, after the path.
  nav: { reference: "Reference", search: "Search" },
  // A page's name inside a sentence, where it is a link.
  inSentence: { path: "path", reference: "reference" },
  pathTitle: "The path, from zero to production",
  pathCount: "{total} lessons in {levels} levels.",
  pathEnd: {
    title: "At the end, your diploma",
    text: "With all {total} lessons completed, Worker\u00a0B signs a diploma with your name, to print or save as a PDF. It has no legal standing.",
    link: "Go to the diploma",
  },
  level: "Level {number}",
  levelCount: "{total} lessons",
  version: "Version",
  source: "Code on GitHub",
  disclaimer:
    "Independent project. Not affiliated with or endorsed by Temporal Technologies.",

  stagesNav: "Lesson stages",
  stages: {
    idea: "Idea",
    practice: "Practice",
    explanation: "Explanation",
    recap: "Recap",
  },
  // From each stage to the next one, and back.
  goTo: ["Go to practice", "Read the explanation", "Go to the recap"],
  backTo: ["Back to the idea", "Back to practice", "Back to the explanation"],
  question: { right: "That's right.", wrong: "Not quite.", correct: "The right one is: {option}" },
  options: {
    two: "There are 2 cases. Open both and compare.",
    count: "There are {count} cases. Open them all and compare.",
    closed: "Choose a case to see what happened.",
    seen: "seen",
  },
  term: { lesson: "Taught in lesson {number}", glossary: "See it in the glossary" },

  // What each kind of span means, for the legend and for screen readers.
  timeline: {
    wait: "Waiting: nothing runs",
    failed: "Failed or was cut short",
    done: "Finished",
    lost: "It ran, but the service did not get its result",
    cut: "It was cut off halfway: the Worker died before it finished",
    skipped: "Did not start",
    saved: "in the Temporal Service",
    // The decimal mark of a time: 12,3 or 12.3.
    decimal: ".",
  },

  lesson: {
    number: "Lesson {number}",
    // A no-break space: the number never starts a line by itself.
    reference: "lesson\u00a0{number}",
    outcome: "After this lesson you can {outcome}",
    tested: "Tested with the TypeScript SDK {sdk} and Temporal Server {server}.",
    reviewed: "Reviewed on {date}.",
    sources: "Official sources",
    report: "Found a mistake?",
    reportAccount: "The link opens an issue on GitHub; you need an account.",
    following: "Continue",
    next: "Next lesson: {number}, {title}",
    last: "This is the last lesson of the path.",
    backToPath: "See the full path",
    // The recap's block of links to the reference.
    inReference: "In the reference",
    newTerms: "New terms in this lesson",
    sheet: "To look up while you code, in {sheet}",
    unstable: "What it uses that is not stable yet",
  },

  referencePage: {
    title: "Reference",
    description:
      "The glossary, timeouts and retries, and Temporal versions: to come back to a fact without redoing the lesson.",
    lead: "To come back to a fact without redoing the lesson: the vocabulary, the defaults and the versions. Every fact links to the official documentation.",
    timeouts:
      "Which timeout to set, what happens when it runs out and how an Activity is retried, with the TypeScript SDK.",
    glossary: "{count} terms from the lessons, from {first} to {last}, each with the lesson that teaches it.",
    versions:
      "The code of {count} of the {total} lessons was tested with Temporal CLI {cli} (Server {server}) and the TypeScript SDK {sdk}. As of {date}, the latest are Server {latestServer} and CLI {latestCli}, not tested here yet.",
    noScript: "Search needs JavaScript. Without it, you find everything from this page and the {path}.",
    closing: "To learn a topic from the start, follow the {path}.",
  },

  glossary: {
    title: "Glossary",
    description: "{count} Temporal terms, each with the lesson that teaches it and its official page.",
    lead: "{count} terms from the lessons, from {first} to {last}. Each one says which lesson teaches it and links to the official documentation.",
    letters: "Letters",
    terms: "Terms",
    // The line under each name, then the line after its definition.
    // The English page has no Spanish words.
    spanish: "",
    code: "In code:",
    taught: "Taught in lesson",
    sheet: "In Timeouts and retries:",
    related: "Related:",
    doc: "Official documentation",
    toLetters: "Letters",
  },

  sheet: {
    title: "Timeouts and retries",
    description:
      "Which timeout to set, what happens when it runs out, the default Retry Policy and Heartbeats, with the TypeScript SDK.",
    lead: "Which timeout to set, what happens when it runs out and how an Activity is retried, with the TypeScript SDK. Every fact links to its source.",
    tested: "The examples were tested with the TypeScript SDK {sdk} and Temporal Server {server}.",
    checked: "The other facts were checked against the documentation and the types of SDK {sdk}.",
  },
  onThisPage: "On this page",
  // The last line of each section of the sheet and the versions page. The
  // footer's link to the code is `source`.
  sourceLine: {
    docs: "Source, on docs.temporal.io:",
    // When the line names more than one page.
    docsMany: "Sources, on docs.temporal.io:",
    lesson: "{lesson} explains it.",
    // The link in it: a lesson's name starts the English sentence.
    link: "Lesson\u00a0{number}",
  },
  // A note in the margin, where a fact holds for one version.
  versionNote: {
    label: "Version.",
    other: "Using another one?",
    workerVersioning:
      "With CLI {cli}, {command} still works, but it is deprecated and prints a warning. Its replacement is on {versions}.",
  },

  versions: {
    title: "Versions",
    description:
      "Which versions the lessons were tested with, which are out today and what is not stable yet.",
    lead: "Does a Perdura example hold for your version? What the lessons were tested with, what came out since and how to see what you use.",
    reviewed:
      "Reviewed on {date}. This page has no fixed review date: for the latest, see the {notes}.",
    notes: "release notes",
    testedCode:
      "The code of {count} of the {total} lessons was tested with Temporal CLI {cli} and the TypeScript SDK {sdk}.",
    untested: "Lessons {list} have no tested code.",
    notYet:
      "Nothing has been tested yet with Server {latestServer} or CLI {latestCli}, released on {date}.",
  },

  searchPage: {
    title: "Search",
    description: "Search the reference, the glossary and the lessons.",
    label: "Search the reference and the lessons",
    submit: "Search",
    hint: "Search the reference, the glossary and the lessons. Try {examples}.",
    // Three, so that every language has three.
    examples: ["heartbeat", "retries", "Schedule-To-Close"],
    or: "or",
    loading: "Searching for “{q}”…",
    results: "Results for “{q}”: {parts}.",
    part: "{n} in {group}",
    more: "Only the first {n}. Add a word to narrow it down.",
    dropped: "Words not on the site, left out of the search: {words}.",
    word: "“{word}”",
    groups: { reference: "Reference", glossary: "Glossary", lesson: "Lessons" },
    none: "No results for “{q}”.",
    noneHelp: "Try fewer words, or Temporal's own name for it: the site uses Temporal's terms.",
    glossaryLink: "See the glossary",
    docs: "Search the Temporal documentation",
    unavailable: "Search is not available.",
    unavailableHelp: "The search index could not be loaded.",
    retry: "Try again",
    toReference: "Go to the reference",
    // Words that say nothing in a search, left out of it. Each one is written
    // as a key: lower case, without accents.
    stopWords:
      "a about am an and are as at be been between but by can could did difference differences do does for from had has have how i if in into is it its me my not of on or our should so than that the their them then there these they this to us versus vs was we what when where which who why will with would you your",
    noScript:
      "Search needs JavaScript. Without it, you find everything from the {reference} and the {path}.",
  },

  history: {
    events: {
      WorkflowExecutionStarted: "The execution started[: {value}]",
      WorkflowExecutionCompleted: "The execution finished[ and returned\u00a0{value}]",
      WorkflowExecutionFailed: "The execution failed[: {failure}][, {timeout} ran out]",
      WorkflowExecutionTimedOut: "The execution ran out of time",
      WorkflowExecutionCancelRequested: "A request to cancel the execution arrived",
      WorkflowExecutionCanceled: "The execution was canceled",
      WorkflowExecutionTerminated: "The execution was closed by force, from outside",
      WorkflowExecutionContinuedAsNew: "The execution went on as a new one[, with {value}]",
      WorkflowExecutionSignaled: "The Signal {name} arrived[: {value}]",
      WorkflowExecutionUpdateAdmitted: "An Update[, {name},] was written down before being accepted",
      WorkflowExecutionUpdateAccepted: "The Update {name} was accepted[: {value}]",
      WorkflowExecutionUpdateCompleted:
        "The Update {name} finished[ and returned\u00a0{value}][, with the error {failure}]",
      WorkflowExecutionOptionsUpdated: "The options of the execution changed",
      WorkflowPropertiesModified: "The Workflow changed its Memo",
      WorkflowPropertiesModifiedExternally: "Someone changed properties of the execution from outside",
      ActivityPropertiesModifiedExternally: "Someone changed options of an Activity from outside",
      WorkflowExecutionPaused: "The execution was paused",
      WorkflowExecutionUnpaused: "The execution went on after the pause",
      WorkflowTaskScheduled: "The service asked for a Worker",
      WorkflowTaskStarted: "A Worker picked up the Workflow",
      WorkflowTaskCompleted: "The Worker said what comes next",
      WorkflowTaskFailed: "The Workflow code failed[: {failure}]",
      WorkflowTaskTimedOut: "The Worker did not answer in time[: {timeout}]",
      ActivityTaskScheduled: "{name} was requested",
      ActivityTaskStarted: "A Worker picked it up, attempt\u00a0{attempt}",
      ActivityTaskCompleted: "{name} finished[ and returned\u00a0{value}]",
      ActivityTaskFailed: "{name} failed and will not be retried[: {failure}]",
      ActivityTaskTimedOut: "{name} ran out of time[: {timeout}][, after {failure}]",
      ActivityTaskCancelRequested: "The Workflow asked to cancel {name}",
      ActivityTaskCanceled: "{name} was canceled",
      TimerStarted: "A wait of\u00a0{wait} started",
      TimerFired: "The wait of\u00a0{wait} is over",
      TimerCanceled: "The wait of\u00a0{wait} was canceled",
      StartChildWorkflowExecutionInitiated: "The Child Workflow {name} was requested",
      StartChildWorkflowExecutionFailed: "The Child Workflow {name} could not start",
      ChildWorkflowExecutionStarted: "The Child Workflow {name} started",
      ChildWorkflowExecutionCompleted: "The Child Workflow {name} finished[ and returned\u00a0{value}]",
      ChildWorkflowExecutionFailed: "The Child Workflow {name} failed[: {failure}]",
      ChildWorkflowExecutionCanceled: "The Child Workflow {name} was canceled",
      ChildWorkflowExecutionTimedOut: "The Child Workflow {name} ran out of time",
      ChildWorkflowExecutionTerminated: "The Child Workflow {name} was closed by force",
      SignalExternalWorkflowExecutionInitiated:
        "The Workflow asked to send the Signal {name}[: {value}]",
      SignalExternalWorkflowExecutionFailed: "The Signal {name} could not be sent",
      ExternalWorkflowExecutionSignaled: "The Signal {name} reached its Workflow",
      RequestCancelExternalWorkflowExecutionInitiated: "The Workflow asked to cancel {name}",
      RequestCancelExternalWorkflowExecutionFailed: "Canceling {name} could not be requested",
      ExternalWorkflowExecutionCancelRequested: "{name} got the request to cancel",
      MarkerRecorded: "The marker {name} was saved[: {value}]",
      UpsertWorkflowSearchAttributes: "The Search Attribute {name} was saved[: {value}]",
      NexusOperationScheduled: "The Nexus operation {name} was requested",
      NexusOperationStarted: "The Nexus operation {name} started",
      NexusOperationCompleted: "The Nexus operation {name} finished[ and returned\u00a0{value}]",
      NexusOperationFailed: "The Nexus operation {name} failed[: {failure}]",
      NexusOperationCanceled: "The Nexus operation {name} was canceled",
      NexusOperationTimedOut: "The Nexus operation {name} ran out of time[: {timeout}]",
      NexusOperationCancelRequested: "The Workflow asked to cancel the Nexus operation {name}",
      NexusOperationCancelRequestCompleted: "The Nexus operation {name} got the request to cancel",
      NexusOperationCancelRequestFailed:
        "Canceling the Nexus operation {name} could not be requested",
    },
    columns: { id: "ID", event: "Event", says: "What it says", data: "Data" },
    attempt: "attempt\u00a0{attempt}",
    open: "Still open: the execution",
    timer: "the wait of\u00a0{wait}",
    deployed: "The new code was deployed here",
    left: "WorkflowTask Events left out:\u00a0{count}",
  },
  code: {
    copy: "Copy",
    copied: "Copied",
    added: "added",
    moved: "moved",
    changed: "changed",
    removed: "removed",
    from: "from line\u00a0{line}",
  },
  simulator: {
    label: "Simulator",
    choose: "When does the Worker die?",
    compare: "The code is the same in all three crashes. They are compared at the end.",
    chooseHint: "If you choose another crash, another repair starts.",
    moments: {
      wait: "During the wait",
      quote: "During createQuote",
      reminder: "During remindCustomer",
    },
    untried: "Not tried yet",
    results: {
      wait: "Nothing ran twice",
      quote: "createQuote: 2\u00a0attempts",
      reminder: "remindCustomer: 2\u00a0attempts",
    },
    preview: { wait: "It dies here", quote: "It dies here", reminder: "It dies here" },
    run: "Crash {number} of {total}:",
    another: "Choose another",
    steps: "Steps",
    at: "Step",
    turn: "crash",
    previous: "Previous",
    resultsTitle: "Results",
    counted: "Results: {tried} of {total}.",
    try: "Try",
    step: "Step {step} of {total}",
    status: {
      ready: "Worker {worker}, waiting",
      running: "Worker {worker}, running",
      waiting: "Worker {worker}, waiting",
      replay: "Worker {worker}, replaying",
      retry: "Worker {worker}, retrying",
      saved: "Worker {worker}, waiting",
      down: "No Worker",
      idle: "No Worker",
      done: "Finished",
    },
    actions: {
      begin: { label: "Start the repair", hint: "The service hands the work to Worker A." },
      kill: {
        label: "Kill Worker A",
        hint: "Worker A stops running the code and loses its memory.",
      },
      finish: { label: "Let {activity} finish" },
      timer: { label: "Let the 3\u00a0days pass" },
      timeout: {
        label: "Let the 10\u00a0seconds pass",
        hint: "{activity} has 10 seconds to answer. That limit is its timeout.",
      },
      start: {
        label: "Start Worker B",
        hint: "Worker B asks the service for the pending work.",
      },
      follow: {
        resume: "Let Worker B pick up the Workflow",
        wait: "Let the code reach the wait",
        reminder: "Let the code reach remindCustomer",
        end: "Let the code finish",
      },
      again: {
        wait: "Try the crash during the wait",
        quote: "Try the crash during createQuote",
        reminder: "Try the crash during remindCustomer",
      },
      explain: {
        label: "Read the explanation",
        hint: "What was not saved runs again; what was saved is read.",
      },
    },
    back: "See the previous step",
    lost: "lost",
    from: "from Event {id}",
    marks: { now: "in progress", ran: "ran", read: "read from the history", died: "died" },
    read: "read",
    workers: "A and B: Workers",
    predictions: {
      wait: {
        ask: "When Worker B starts, what will run again?",
        answers: [
          {
            say: "Nothing",
            verdict:
              "You said “nothing”, and you were right: createQuote already had its result, and the service keeps the timer.",
          },
          {
            say: "createQuote",
            verdict:
              "You said createQuote. Its result was already in Event 7: it is read, not run.",
          },
          {
            say: "createQuote and the wait",
            verdict:
              "You said createQuote and the wait. The code starts over, but what is saved is read: nothing repeats.",
          },
        ],
      },
      quote: {
        ask: "When Worker B starts, what will run again?",
        answers: [
          {
            say: "Nothing: it was already requested",
            verdict:
              "You said “nothing”. Event 5 keeps the request, not the result. With no result, it runs again.",
          },
          {
            say: "createQuote",
            verdict: "You said createQuote, and you were right: attempt 1 left no result.",
          },
          {
            say: "Nothing: it ends with an error",
            verdict:
              "You said an error. The Worker died, not the repair: the service scheduled another attempt.",
          },
        ],
      },
      reminder: {
        ask: "When Worker B starts, what will run again?",
        answers: [
          {
            say: "createQuote and remindCustomer",
            verdict:
              "You said both. remindCustomer, yes. createQuote, no: its result was already in Event 7.",
          },
          {
            say: "Nothing: it was already requested",
            verdict:
              "You said “nothing”. Event 16 keeps the request, not the result. With no result, it runs again.",
          },
          {
            say: "remindCustomer",
            verdict:
              "You said remindCustomer, and you were right: it was the only one with no saved result.",
          },
        ],
      },
    },
    predicted: "You predicted: “{answer}”.",
    memory: "Memory:",
    stories: {
      wait: [
        {
          did: "Nothing has run yet.",
          changed: [
            "Code: you will kill Worker A on line 2, the wait.",
            "Worker: A, waiting.",
            "History: empty.",
          ],
        },
        {
          did: "You started the repair.",
          changed: [
            "Code: Worker A runs line 1, createQuote.",
            "History: new Events 1 and 5, “A quote was requested”.",
          ],
          why: "The request was saved; there is no result yet.",
        },
        {
          did: "createQuote finished.",
          changed: [
            "History: new Event 7, 'quote-17'.",
            "Memory: quote = 'quote-17'.",
            "Code: it went on to line 2, the wait. New Event 11.",
          ],
          why: "First the result is saved; then the code goes on.",
        },
        {
          did: "You killed Worker A.",
          changed: [
            "Worker: A died on line 2, the wait.",
            "Memory: quote = 'quote-17' is lost.",
            "History: no change.",
          ],
          why: "The history lives in the service, not in the Worker.",
        },
        {
          did: "3 days went by.",
          changed: [
            "Clock: the 3-day wait is over.",
            "Code: nobody is running it.",
            "History: new Event 12, “The 3 days went by”.",
          ],
          why: "The service keeps the timer, not a Worker.",
        },
        {
          did: "Worker B started.",
          changed: [
            "Code: B starts from line 1, createQuote.",
            "History: Event 7 is being read.",
            "Memory: quote = 'quote-17', again.",
          ],
          why: "createQuote does not run: its result was already saved.",
        },
        {
          did: "The code reached the wait.",
          changed: [
            "Code: line 2, the wait, is read from the history.",
            "History: Event 12 is being read.",
          ],
          why: "No new wait starts. This is a replay: the code runs again and reads what was saved.",
        },
        {
          did: "The code reached remindCustomer.",
          changed: [
            "Code: Worker B runs line 3, remindCustomer.",
            "History: new Event 16, “A reminder was requested”.",
          ],
          why: "It was not in the history: it is new work.",
        },
        {
          did: "remindCustomer finished.",
          changed: [
            "History: new Events 18 and 22, “The repair finished”.",
            "Code: line 3, remindCustomer, the last one, is done.",
          ],
          why: "Each step ran only once.",
        },
      ],
      quote: [
        {
          did: "Nothing has run yet.",
          changed: [
            "Code: you will kill Worker A on line 1, createQuote.",
            "Worker: A, waiting.",
            "History: empty.",
          ],
        },
        {
          did: "You started the repair.",
          changed: [
            "Code: Worker A runs line 1, createQuote.",
            "History: new Events 1 and 5, “A quote was requested”.",
          ],
          why: "The request was saved; there is no result yet.",
        },
        {
          did: "You killed Worker A.",
          changed: [
            "Worker: A died on line 1, halfway through createQuote.",
            "History: no change. Attempt 1 got no answer.",
          ],
          why: "The service does not know whether the quote was created.",
        },
        {
          did: "10 seconds went by with no answer.",
          changed: [
            "Clock: the 10-second timeout ran out.",
            "Service: it scheduled attempt 2.",
            "History: no change.",
          ],
          why: "An attempt that will be retried leaves no Event: the history gets one only when the Activity completes or runs out of retries.",
        },
        {
          did: "Worker B started.",
          changed: [
            "Worker: B runs createQuote, attempt 2, with the data from Event 5.",
            "Code: line 1 waits for that result; the Workflow is not running yet.",
            "History: no change.",
          ],
          why: "Attempt 1 left no result: there is nothing to read.",
        },
        {
          did: "createQuote finished.",
          changed: [
            "History: new Event 7, 'quote-17'.",
            "Memory: nothing yet; the Workflow still has to read it.",
          ],
          why: "There may now be two quotes, one per attempt: that is why idempotency exists (lesson 2.4).",
        },
        {
          did: "Worker B picked up the Workflow.",
          changed: [
            "Code: it starts from line 1, createQuote.",
            "History: Event 7 is being read.",
            "Memory: quote = 'quote-17'.",
          ],
          why: "This is a replay: the code runs again and reads what was saved.",
        },
        {
          did: "The code reached the wait.",
          changed: [
            "Code: it went on to line 2, the wait.",
            "History: new Event 11, “The 3-day wait started”.",
          ],
          why: "It was not in the history: it is a new wait.",
        },
        {
          did: "3 days went by.",
          changed: [
            "Clock: the 3-day wait is over.",
            "History: new Events 12 and 16, “A reminder was requested”.",
            "Code: Worker B runs line 3, remindCustomer.",
          ],
        },
        {
          did: "remindCustomer finished.",
          changed: [
            "History: new Events 18 and 22, “The repair finished”.",
            "Code: line 3, remindCustomer, the last one, is done.",
          ],
          why: "createQuote started twice; the wait and the reminder, once.",
        },
      ],
      reminder: [
        {
          did: "Nothing has run yet.",
          changed: [
            "Code: you will kill Worker A on line 3, remindCustomer.",
            "Worker: A, waiting.",
            "History: empty.",
          ],
        },
        {
          did: "You started the repair.",
          changed: [
            "Code: Worker A runs line 1, createQuote.",
            "History: new Events 1 and 5, “A quote was requested”.",
          ],
          why: "The request was saved; there is no result yet.",
        },
        {
          did: "createQuote finished.",
          changed: [
            "History: new Event 7, 'quote-17'.",
            "Memory: quote = 'quote-17'.",
            "Code: it went on to line 2, the wait. New Event 11.",
          ],
          why: "First the result is saved; then the code goes on.",
        },
        {
          did: "3 days went by.",
          changed: [
            "Clock: the 3-day wait is over.",
            "History: new Events 12 and 16, “A reminder was requested”.",
            "Code: Worker A runs line 3, remindCustomer.",
          ],
        },
        {
          did: "You killed Worker A.",
          changed: [
            "Worker: A died on line 3, halfway through remindCustomer.",
            "Memory: quote = 'quote-17' is lost.",
            "History: no change. Attempt 1 got no answer.",
          ],
          why: "The service does not know whether the reminder went out.",
        },
        {
          did: "10 seconds went by with no answer.",
          changed: [
            "Clock: the 10-second timeout ran out.",
            "Service: it scheduled attempt 2.",
            "History: no change.",
          ],
          why: "An attempt that will be retried leaves no Event: the history gets one only when the Activity completes or runs out of retries.",
        },
        {
          did: "Worker B started.",
          changed: [
            "Worker: B runs remindCustomer, attempt 2, with the data from Event 16.",
            "Code: line 3 waits for that result; the Workflow is not running yet.",
            "History: no change.",
          ],
          why: "Attempt 1 left no result: there is nothing to read.",
        },
        {
          did: "remindCustomer finished.",
          changed: ["History: new Event 18, “The customer was reminded”.", "Memory: nothing yet."],
          why: "It is saved now: it does not run again.",
        },
        {
          did: "Worker B picked up the Workflow.",
          changed: [
            "Code: it starts from line 1, createQuote.",
            "History: Event 7 is being read.",
            "Memory: quote = 'quote-17', again.",
          ],
          why: "This is a replay: the code runs again and reads what was saved. createQuote does not repeat.",
        },
        {
          did: "The code reached the wait.",
          changed: [
            "Code: line 2, the wait, is read from the history.",
            "History: Event 12 is being read.",
          ],
          why: "The wait does not repeat either.",
        },
        {
          did: "The code reached remindCustomer.",
          changed: [
            "Code: line 3, remindCustomer, is read from the history.",
            "History: Event 18 is being read.",
          ],
          why: "Attempt 2 had already completed it.",
        },
        {
          did: "The code finished.",
          changed: ["History: new Event 22, “The repair finished”."],
          why: "remindCustomer started twice; createQuote and the wait, once.",
        },
      ],
    },
    result: "Result:",
    retried: "Attempt {attempt}.",
    failed: "The one before failed:",
    error: "See the recorded error",
    historyTitle: "History saved by the service",
    historyShort: "Saved history",
    news: {
      title: "History",
      saved: ["New: Event {last}", "New: Events {first} and {last}", "New: Events {first} to {last}"],
      reading: "Event {id} is being read",
      same: "Event {id} matches",
      different: "Event {id} does not match",
      none: "No new Events",
    },
    fresh: "New",
    columns: { id: "ID", event: "What happened", state: "State" },
    states: {
      Started: "Started",
      Scheduled: "Scheduled",
      Completed: "Completed",
      Fired: "Fired",
      Failed: "Failed",
      Signaled: "Received",
      Canceled: "Canceled",
    },
    events: {
      WorkflowExecutionStarted: "The repair started",
      WorkflowTaskScheduled: "The service asked for a Worker",
      WorkflowTaskStarted: "A Worker picked up the code",
      WorkflowTaskCompleted: "The Worker said what comes next",
      "ActivityTaskScheduled createQuote": "A quote was requested",
      "ActivityTaskStarted createQuote": "A Worker picked up the quote",
      "ActivityTaskCompleted createQuote": "The quote was ready",
      TimerStarted: "The 3-day wait started",
      TimerFired: "The 3\u00a0days went by",
      "ActivityTaskScheduled remindCustomer": "A reminder was requested",
      "ActivityTaskStarted remindCustomer": "A Worker picked up the reminder",
      "ActivityTaskCompleted remindCustomer": "The customer was reminded",
      WorkflowExecutionCompleted: "The repair finished",
      WorkflowTaskFailed: "The code did not match",
      "ActivityTaskScheduled notifyShop": "A note to the workshop was requested",
      "ActivityTaskStarted notifyShop": "A Worker picked up the note to the workshop",
      "ActivityTaskCompleted notifyShop": "The workshop got the note",
    },
    reading: "Being read",
    compared: { same: "Matches", different: "Does not match" },
    nothing: "nothing yet",
    attempt: "No Event yet: {activity}, attempt {attempt}",
    pending: { running: "In progress", lost: "No answer", waiting: "Waiting for a Worker", failing: "Will fail again" },
    emptyHistory: "Empty. Every step the service saves will appear here.",
    shown: "Showing {shown} of {total} Events.",
    already: ["Already there: {last}", "Already there: {first} and {last}"],
    showAll: "Show all",
    showMain: "Show the main ones",
    note: "Guided simulation with compressed time. The history was recorded on a real server.",
    transcript: "Read the three runs as text, with their results",
    noScript:
      "Without JavaScript you cannot step through it. The three runs are below, told step by step.",
  },
  change: {
    choose: "Which change do you deploy?",
    compare: "All three start from the same history. They are compared at the end.",
    chooseHint: "If you choose another change, another repair starts.",
    moments: {
      reorder: "Remind before waiting",
      "longer-wait": "Wait 5 days, not 3",
      "new-step": "Add a step at the end",
    },
    results: {
      reorder: "It got stuck",
      "longer-wait": "It went on, after 3 days",
      "new-step": "It ran, with the new step",
    },
    preview: {
      reorder: "Swapped",
      "longer-wait": "Becomes 5\u00a0days",
      "new-step": "A step is added",
    },
    run: "Change {number} of {total}:",
    another: "Choose another",
    turn: "change",
    status: {
      waiting: "Worker {worker}, waiting",
      deployed: "Worker {worker}, new code",
      replay: "Worker {worker}, replaying",
      mismatch: "Worker {worker}, replaying",
      failed: "Worker {worker}, with an error",
      running: "Worker {worker}, running",
      done: "Finished",
    },
    actions: {
      ready: {
        label: "Deploy the change",
        hint: "Worker A stops and Worker B starts, with the new code.",
      },
      deployed: {
        label: "Let the 3\u00a0days pass",
        hint: "The service hands the repair to Worker B.",
      },
      follow: { wait: "Let the code reach the wait", reminder: "Let the code reach remindCustomer" },
      mismatch: { label: "Let Worker B report the mismatch" },
      failed: {
        label: "Roll back to the previous code",
        hint: "Worker C starts, with the code this repair knows.",
      },
      finish: { label: "Let {activity} finish" },
      again: {
        reorder: "Try swapping the lines",
        "longer-wait": "Try a longer wait",
        "new-step": "Try a new step at the end",
      },
      explain: {
        label: "Read the explanation",
        hint: "Up to the place the history has reached, the code has to ask for the same steps, in the same order; what comes after can change.",
      },
    },
    marks: { now: "in progress", ran: "ran", read: "matches", died: "does not match" },
    read: "matches",
    changed: "changed line",
    was: "before: '3 days'",
    predictions: {
      reorder: {
        ask: "When Worker B picks up this repair, what will happen?",
        answers: [
          {
            say: "It goes on with the rest",
            verdict:
              "You said it goes on. It cannot: the code asks for remindCustomer and, in that place, the history has a wait.",
          },
          {
            say: "It gets stuck",
            verdict:
              "You said it gets stuck, and you were right: it is still open, and every attempt will fail the same way.",
          },
          {
            say: "It fails and closes",
            verdict:
              "You said it fails and closes. It stays open: when the code does not match, the service tries again.",
          },
        ],
      },
      "longer-wait": {
        ask: "When Worker B picks up this repair, what will happen?",
        answers: [
          {
            say: "It goes on with the rest",
            verdict:
              "You said it goes on, and you were right: the history has a wait too. Its length is not compared.",
          },
          {
            say: "It gets stuck",
            verdict:
              "You said it gets stuck. No: the history has a wait too, and its length is not compared.",
          },
          {
            say: "It fails and closes",
            verdict:
              "You said it fails and closes. There is no error: the history has a wait too, and its length is not compared.",
          },
        ],
      },
      "new-step": {
        ask: "When Worker B picks up this repair, what will happen?",
        answers: [
          {
            say: "It goes on with the rest",
            verdict:
              "You said it goes on, and you were right: what is saved matches, and the new step comes after it.",
          },
          {
            say: "It gets stuck",
            verdict:
              "You said it gets stuck. No: what is saved matches, and the new step comes after it.",
          },
          {
            say: "It fails and closes",
            verdict:
              "You said it fails and closes. There is no error: what is saved matches, and the new step comes after it.",
          },
        ],
      },
    },
    stories: {
      reorder: [
        {
          did: "An open repair is halfway through its wait.",
          changed: [
            "Code: A is on line 2, the wait.",
            "Memory: quote = 'quote-17'.",
            "History: it already has Events 1, 5, 7 and 11.",
          ],
          why: "You will swap lines 2 and 3: the wait and remindCustomer.",
        },
        {
          did: "You deployed the change.",
          changed: [
            "Code: remindCustomer moved to line 2, and the wait, to line 3.",
            "Worker: A stopped and B started, with no memory.",
            "History: no change.",
          ],
          why: "B has not picked up this repair yet: that is why there is no error.",
        },
        {
          did: "After 3 days, B picked up the repair.",
          changed: [
            "Clock: the wait is over. New Event 12.",
            "Code: line 1, createQuote, matches Event 5.",
            "Memory: quote = 'quote-17'. Event 7 is being read.",
          ],
          why: "The code asks for the same step that is already saved.",
        },
        {
          did: "The code reached remindCustomer.",
          changed: [
            "Code: line 2 asks for remindCustomer.",
            "History: it has a wait there. Event 11 does not match.",
          ],
          why: "A step that does not match cannot be skipped.",
        },
        {
          did: "Worker B reported that it does not match.",
          changed: [
            "History: new Event 15, “The code did not match”.",
            "Memory: quote = 'quote-17' is lost.",
            "Service: it scheduled another attempt, which will fail too.",
          ],
          why: "The repair does not fail: it stays open, and stuck.",
        },
        {
          did: "You rolled back to the previous code.",
          changed: [
            "Worker: C started, with the code from before.",
            "Code: line 1, createQuote, matches Event 5.",
            "Memory: quote = 'quote-17'. Event 7 is being read.",
          ],
          why: "The error did not break what was already saved.",
        },
        {
          did: "The code reached the wait.",
          changed: ["Code: line 2, the wait, matches Event 11.", "History: Event 12 is being read."],
          why: "The wait is already over: no new one starts.",
        },
        {
          did: "The code reached remindCustomer.",
          changed: [
            "Code: Worker C runs line 3, remindCustomer.",
            "History: new Event 19, “A reminder was requested”.",
          ],
          why: "It was not in the history: it is new work.",
        },
        {
          did: "remindCustomer finished.",
          changed: [
            "History: new Events 21 and 25, “The repair finished”.",
            "Code: line 3, remindCustomer, the last one, is done.",
          ],
          why: "There was only one reminder: B never got to run remindCustomer.",
        },
      ],
      "longer-wait": [
        {
          did: "An open repair is halfway through its wait.",
          changed: [
            "Code: A is on line 2, the wait.",
            "Memory: quote = 'quote-17'.",
            "History: it already has Events 1, 5, 7 and 11.",
          ],
          why: "You will change line 2, the wait: '3 days' becomes '5 days'.",
        },
        {
          did: "You deployed the change.",
          changed: [
            "Code: line 2, the wait, now says '5 days'; before, '3 days'.",
            "Worker: A stopped and B started, with no memory.",
            "History: no change.",
          ],
          why: "B has not picked up this repair yet.",
        },
        {
          did: "After 3 days, B picked up the repair.",
          changed: [
            "Clock: the wait is over. New Event 12.",
            "Code: line 1, createQuote, matches Event 5.",
            "Memory: quote = 'quote-17'. Event 7 is being read.",
          ],
          why: "The code asks for the same step that is already saved.",
        },
        {
          did: "The code reached the wait.",
          changed: [
            "Code: line 2 asks for a wait, and matches Event 11.",
            "History: Event 12 is being read.",
          ],
          why: "What is compared is the step, not its length.",
        },
        {
          did: "The code reached remindCustomer.",
          changed: [
            "Code: Worker B runs line 3, remindCustomer.",
            "History: new Event 16, “A reminder was requested”.",
          ],
          why: "It was not in the history: it is new work.",
        },
        {
          did: "remindCustomer finished.",
          changed: [
            "History: new Events 18 and 22, “The repair finished”.",
            "Code: line 3, remindCustomer, the last one, is done.",
          ],
          why: "It waited 3 days: that wait had already been requested.",
        },
      ],
      "new-step": [
        {
          did: "An open repair is halfway through its wait.",
          changed: [
            "Code: A is on line 2, the wait.",
            "Memory: quote = 'quote-17'.",
            "History: it already has Events 1, 5, 7 and 11.",
          ],
          why: "You will add notifyShop after line 3, remindCustomer.",
        },
        {
          did: "You deployed the change.",
          changed: [
            "Code: line 4, notifyShop, is new.",
            "Worker: A stopped and B started, with no memory.",
            "History: no change.",
          ],
          why: "B has not picked up this repair yet.",
        },
        {
          did: "After 3 days, B picked up the repair.",
          changed: [
            "Clock: the wait is over. New Event 12.",
            "Code: line 1, createQuote, matches Event 5.",
            "Memory: quote = 'quote-17'. Event 7 is being read.",
          ],
          why: "The code asks for the same step that is already saved.",
        },
        {
          did: "The code reached the wait.",
          changed: ["Code: line 2, the wait, matches Event 11.", "History: Event 12 is being read."],
          why: "The wait is already over: no new one starts.",
        },
        {
          did: "The code reached remindCustomer.",
          changed: [
            "Code: Worker B runs line 3, remindCustomer.",
            "History: new Event 16, “A reminder was requested”.",
          ],
          why: "It was not in the history: it is new work.",
        },
        {
          did: "remindCustomer finished.",
          changed: [
            "History: new Events 18 and 22, “A note to the workshop was requested”.",
            "Code: Worker B runs line 4, notifyShop.",
          ],
          why: "The history had not got that far: there is nothing to compare with.",
        },
        {
          did: "notifyShop finished.",
          changed: [
            "History: new Events 24 and 28, “The repair finished”.",
            "Code: line 4, notifyShop, the last one, is done.",
          ],
          why: "The new step ran because it comes after what was saved.",
        },
      ],
    },
  },
  lostAnswer: {
    choose: "What does the network lose?",
    compare: "The charge is the same in all three failures. They are compared at the end.",
    chooseHint: "If you choose another failure, another charge starts.",
    moments: {
      "lost-answer": "The answer",
      "lost-request": "The request",
      "with-key": "The answer, with an idempotency key",
    },
    results: {
      "lost-answer": "2\u00a0charges",
      "lost-request": "1\u00a0charge",
      "with-key": "1\u00a0charge",
    },
    preview: {
      "lost-answer": "No answer",
      "lost-request": "Never arrives",
      "with-key": "No answer",
    },
    run: "Failure {number} of {total}:",
    turn: "failure",
    status: {
      ready: "Worker {worker}, waiting",
      running: "Worker {worker}, attempt 1",
      cut: "Worker {worker}, got an error",
      retry: "Worker {worker}, attempt 2",
      answered: "Worker {worker}, waiting",
      done: "Finished",
    },
    actions: {
      ready: { label: "Start the charge", hint: "The service hands chargeCard to Worker A." },
      running: {
        label: "Cut the connection",
        after: "It will be cut after the payment system charges the card.",
        before: "It will be cut before the request reaches the payment system.",
      },
      cut: {
        label: "Let the 5\u00a0seconds pass",
        hint: "This Retry Policy waits 5 seconds before attempt 2. The service keeps that timer.",
      },
      retry: { label: "Let chargeCard finish", hint: "This time the connection holds." },
      answered: { label: "Let the Workflow finish" },
      again: {
        "lost-answer": "Try losing the answer",
        "lost-request": "Try losing the request",
        "with-key": "Try with an idempotency key",
      },
      explain: {
        label: "Read the explanation",
        hint: "The Worker always sees the same error, so the Activity is repeated; the idempotency key is what keeps the charge from being repeated.",
      },
    },
    marks: { now: "in progress", ran: "ran", read: "read from the history", died: "failed" },
    column: "Attempt {attempt}",
    attempts: "1 and 2: attempts",
    changed: "changed line",
    predictions: {
      "lost-answer": {
        ask: "Temporal will retry chargeCard. When it is over, how many charges will the customer have?",
        answers: [
          {
            say: "None",
            verdict:
              "You said none. The answer was lost, not the charge: charge-1 was already made, and the retry added another.",
          },
          {
            say: "1 charge",
            verdict:
              "You said 1. The payment system has no way to know that both requests are the same charge.",
          },
          {
            say: "2 charges",
            verdict:
              "You said 2, and you were right: charge-1 was already made, and the retry asked for another.",
          },
        ],
      },
      "lost-request": {
        ask: "Temporal will retry chargeCard. When it is over, how many charges will the customer have?",
        answers: [
          {
            say: "None",
            verdict: "You said none. The retry did arrive: this is the first charge.",
          },
          {
            say: "1 charge",
            verdict:
              "You said 1, and you were right: attempt 1 never arrived, so this one is the first.",
          },
          {
            say: "2 charges",
            verdict:
              "You said 2. Attempt 1 never reached the payment system: there was no charge before.",
          },
        ],
      },
      "with-key": {
        ask: "Temporal will retry chargeCard. When it is over, how many charges will the customer have?",
        answers: [
          {
            say: "None",
            verdict:
              "You said none. The answer was lost, not the charge: charge-1 was made before the cut.",
          },
          {
            say: "1 charge",
            verdict:
              "You said 1, and you were right: the payment system recognized the idempotency key and returned charge-1.",
          },
          {
            say: "2 charges",
            verdict:
              "You said 2. Both attempts carry the same idempotency key: the payment system recognized it and returned charge-1.",
          },
        ],
      },
    },
    memory: "Got:",
    pending: { running: "In progress", backoff: "In 5\u00a0seconds" },
    events: {
      WorkflowExecutionStarted: "Charge started",
      WorkflowTaskScheduled: "The service asked for a Worker",
      WorkflowTaskStarted: "A Worker picked up the code",
      WorkflowTaskCompleted: "The Worker said what comes next",
      "ActivityTaskScheduled chargeCard": "Card charge requested",
      "ActivityTaskStarted chargeCard": "A Worker picked up the charge",
      "ActivityTaskCompleted chargeCard": "The charge went through",
      WorkflowExecutionCompleted: "Charge finished",
    },
    world: {
      title: "Payment system",
      note: "Another company's, over the network. Temporal does not save what happens here.",
      charges: "Charges the payment system made",
      empty: "No charges yet.",
      key: "idempotency key",
      total: "Charged to the card: {total}\u00a0USD",
    },
    stories: {
      "lost-answer": [
        {
          did: "The customer still has to be charged for repair 17.",
          changed: [
            "Code: it sends the request; the answer will get lost.",
            "Payment system: no charges, 0 USD.",
            "History: empty.",
          ],
          why: "chargeCard will charge the customer 85 USD.",
        },
        {
          did: "You started the charge.",
          changed: [
            "Code: Worker A sends the request, attempt 1.",
            "History: new Events 1 and 5, “Card charge requested”.",
            "Payment system: no charges yet.",
          ],
        },
        {
          did: "You cut the connection after the charge.",
          changed: [
            "Payment system: new charge, charge-1, 85 USD.",
            "Worker: it got an error, fetch failed.",
            "History: no change. Attempt 2 in 5 seconds.",
          ],
          why: "The charge was made, and nobody on your side knows.",
        },
        {
          did: "5 seconds went by.",
          changed: [
            "Clock: the pause between attempts is over.",
            "Code: A sends the same request, attempt 2.",
            "History: no change.",
          ],
        },
        {
          did: "chargeCard finished.",
          changed: [
            "Payment system: new charge, charge-2. The total is now 170 USD.",
            "Worker: it got charge-2.",
            "History: new Events 6 and 7, 'charge-2'.",
          ],
          why: "To the payment system, they are two different requests.",
        },
        {
          did: "The Workflow finished.",
          changed: [
            "History: new Event 11, “Charge finished”.",
            "Payment system: no change, 2 charges.",
          ],
          why: "The history keeps one result; it does not count charges.",
        },
      ],
      "lost-request": [
        {
          did: "The customer still has to be charged for repair 17.",
          changed: [
            "Code: it sends the request, which will get lost on the way.",
            "Payment system: no charges, 0 USD.",
            "History: empty.",
          ],
          why: "chargeCard will charge the customer 85 USD.",
        },
        {
          did: "You started the charge.",
          changed: [
            "Code: Worker A sends the request, attempt 1.",
            "History: new Events 1 and 5, “Card charge requested”.",
            "Payment system: no charges yet.",
          ],
        },
        {
          did: "You cut the connection: the request never arrived.",
          changed: [
            "Payment system: no change, no charges.",
            "Worker: it got an error, fetch failed.",
            "History: no change. Attempt 2 in 5 seconds.",
          ],
          why: "To the Worker, it is the same error as losing the answer.",
        },
        {
          did: "5 seconds went by.",
          changed: [
            "Clock: the pause between attempts is over.",
            "Code: A sends the same request, attempt 2.",
            "History: no change.",
          ],
        },
        {
          did: "chargeCard finished.",
          changed: [
            "Payment system: new charge, charge-1, 85 USD.",
            "Worker: it got charge-1.",
            "History: new Events 6 and 7, 'charge-1'.",
          ],
          why: "It is the first charge: attempt 1 never arrived.",
        },
        {
          did: "The Workflow finished.",
          changed: [
            "History: new Event 11, “Charge finished”.",
            "Payment system: no change, 1 charge.",
          ],
        },
      ],
      "with-key": [
        {
          did: "The customer still has to be charged for repair 17.",
          changed: [
            "Code: it sends an idempotency key; the answer will get lost.",
            "Payment system: no charges, 0 USD.",
            "History: empty.",
          ],
          why: "The key comes from the repair: it is the same in every attempt.",
        },
        {
          did: "You started the charge.",
          changed: [
            "Code: A sends the idempotency key repair-17-charge with the request.",
            "History: new Events 1 and 5, “Card charge requested”.",
            "Payment system: no charges yet.",
          ],
        },
        {
          did: "You cut the connection after the charge.",
          changed: [
            "Payment system: new charge, charge-1, with its idempotency key.",
            "Worker: it got an error, fetch failed.",
            "History: no change. Attempt 2 in 5 seconds.",
          ],
          why: "The charge was made, and nobody on your side knows.",
        },
        {
          did: "5 seconds went by.",
          changed: [
            "Clock: the pause between attempts is over.",
            "Code: the same request, with the same idempotency key, attempt 2.",
            "History: no change.",
          ],
        },
        {
          did: "chargeCard finished.",
          changed: [
            "Payment system: no change, 1 charge.",
            "Worker: it got charge-1.",
            "History: new Events 6 and 7, 'charge-1'.",
          ],
          why: "The payment system recognized the idempotency key and returned charge-1.",
        },
        {
          did: "The Workflow finished.",
          changed: [
            "History: new Event 11, “Charge finished”.",
            "Payment system: no change, 1 charge, 85 USD.",
          ],
        },
      ],
    },
  },
  saga: {
    choose: "What goes wrong?",
    compare:
      "In the first two, each step writes down how to undo itself before it runs; in the third, afterwards. They are compared at the end.",
    chooseHint: "If you choose another failure, another repair starts.",
    moments: {
      "card-declined": "Card declined",
      "lost-answer-before": "Answer lost, undo written\u00a0before",
      "lost-answer-after": "Answer lost, undo written\u00a0after",
    },
    results: {
      "card-declined": "`undo` has 3, part\u00a0released",
      "lost-answer-before": "`undo` has 1, part\u00a0released",
      "lost-answer-after": "`undo` is empty, part\u00a0reserved",
    },
    preview: {
      "card-declined": "Declined",
      "lost-answer-before": "No answer",
      "lost-answer-after": "No answer",
    },
    run: "Failure {number} of {total}:",
    turn: "failure",
    status: {
      ready: "Worker {worker}, waiting",
      running: "Worker {worker}, running",
      failed: "Worker {worker}, got an error",
      exhausted: "Worker {worker}, got an error",
      undoing: "Worker {worker}, undoing",
      empty: "Worker {worker}, running",
      undone: "Worker {worker}, waiting",
      done: "Finished, with an error",
    },
    actions: {
      begin: {
        label: "Start the repair",
        hint: "It reserves the part, books the visit, then charges the card.",
      },
      finish: { label: "Let {activity} finish" },
      decline: { label: "Decline the card", hint: "The payment system charges nothing." },
      cut: {
        label: "Cut the connection",
        hint: "It is cut after the supplier reserves the part.",
      },
      retry: {
        label: "Let the retries go by",
        hint: "`reservePart` has 10 seconds in all, retries included. That limit is its `scheduleToCloseTimeout`.",
      },
      catch: { label: "Let the code go on", hint: "The error takes the code to the `catch`." },
      end: { label: "Let the code finish" },
      again: {
        "card-declined": "Try with the card declined",
        "lost-answer-before": "Try losing the answer",
        "lost-answer-after": "Try writing it down after",
      },
      explain: {
        label: "Read the explanation",
        hint: "A step that failed may have happened anyway. Write down how to undo it before you run it.",
      },
    },
    marks: { now: "in progress", ran: "ran", read: "read from the history", died: "failed" },
    column: "Event {id}",
    changed: "moved line",
    joined: "…: if it fails, it writes that to the log and goes on",
    list: {
      empty: "empty",
      reversed: "reversed",
      noted: "written down",
      now: "in progress",
      ran: "done",
    },
    predictions: {
      "card-declined": {
        ask: "The payment system declined the card. Which Activity runs next?",
        answers: [
          {
            say: "`refundCard`",
            verdict:
              "You said `refundCard`, and you were right: it is in the list even though the charge failed, because it was written down first.",
          },
          {
            say: "`cancelTechnician`",
            verdict:
              "You said `cancelTechnician`. `refundCard` goes first: it was written down before the charge.",
          },
          {
            say: "`releasePart`",
            verdict:
              "You said `releasePart`. It was the first one in, and the `catch` starts with the last one: it runs at the end.",
          },
        ],
      },
      "lost-answer-before": {
        ask: "The connection will be cut on every attempt. How does the part end up?",
        answers: [
          {
            say: "Not reserved",
            verdict:
              "You said “not reserved”. `reservePart` failed, but the supplier had already reserved the part: `releasePart` had to release it.",
          },
          {
            say: "Reserved",
            verdict:
              "You said “reserved”. It was, until a moment ago: the `catch` found `releasePart` in the list and released it.",
          },
          {
            say: "Reserved, then released",
            verdict:
              "You said “reserved, then released”, and you were right: `releasePart` was already written down when `reservePart` failed.",
          },
        ],
      },
      "lost-answer-after": {
        ask: "The connection will be cut on every attempt. How does the part end up?",
        answers: [
          {
            say: "Not reserved",
            verdict:
              "You said “not reserved”. `reservePart` failed, but the supplier had already reserved the part, and nobody will release it.",
          },
          {
            say: "Reserved",
            verdict: "You said “reserved”, and you were right: `releasePart` never got into the list.",
          },
          {
            say: "Reserved, then released",
            verdict:
              "You said “reserved, then released”. That needs `releasePart` in the list before the reservation. Here it goes in afterwards.",
          },
        ],
      },
    },
    attempt: "`{activity}`, attempt {attempt}",
    pending: { running: "In progress", backoff: "In 1\u00a0second" },
    events: {
      WorkflowExecutionStarted: "Repair started",
      WorkflowTaskScheduled: "The service asked for a Worker",
      WorkflowTaskStarted: "A Worker picked up the code",
      WorkflowTaskCompleted: "The Worker said what comes next",
      "ActivityTaskScheduled reservePart": "Reservation requested",
      "ActivityTaskStarted reservePart": "A Worker picked up the reservation",
      "ActivityTaskCompleted reservePart": "The part was reserved",
      "ActivityTaskFailed reservePart": "The reservation failed",
      "ActivityTaskScheduled bookTechnician": "Visit requested",
      "ActivityTaskStarted bookTechnician": "A Worker picked up the visit",
      "ActivityTaskCompleted bookTechnician": "The visit was booked",
      "ActivityTaskScheduled chargeCard": "Card charge requested",
      "ActivityTaskStarted chargeCard": "A Worker picked up the charge",
      "ActivityTaskFailed chargeCard": "The charge failed",
      "ActivityTaskScheduled refundCard": "Refund requested",
      "ActivityTaskStarted refundCard": "A Worker picked up the refund",
      "ActivityTaskCompleted refundCard": "The refund finished",
      "ActivityTaskScheduled cancelTechnician": "Cancellation requested",
      "ActivityTaskStarted cancelTechnician": "A Worker picked up the cancellation",
      "ActivityTaskCompleted cancelTechnician": "The visit was canceled",
      "ActivityTaskScheduled releasePart": "Release requested",
      "ActivityTaskStarted releasePart": "A Worker picked up the release",
      "ActivityTaskCompleted releasePart": "The part was released",
      WorkflowExecutionFailed: "The repair failed",
    },
    world: {
      title: "Outside of Temporal",
      note: "Other systems, over a network.",
      // Beside what a step touched.
      changed: "Changed",
      systems: { part: "Supplier", visit: "Technician", card: "Payment system" },
      states: {
        part: { none: "Nothing reserved", reserved: "Part reserved", released: "Part released" },
        visit: { none: "Nothing booked", booked: "Visit booked", canceled: "Visit canceled" },
        card: { none: "Nothing charged", declined: "Card declined" },
      },
    },
    stories: {
      "card-declined": [
        {
          did: "Repair 17 is about to start.",
          changed: [
            "Code: before each step, it writes down in `undo` how to undo it.",
            "Outside of Temporal: nothing is reserved, booked or charged.",
            "History: empty.",
          ],
          why: "The payment system will decline the card, on the third step.",
        },
        {
          did: "You started the repair.",
          changed: [
            "Memory: `undo` gets `releasePart`, which releases the part.",
            "Code: only then does it ask for `reservePart`.",
            "History: new Events 1 and 5, “Reservation requested”.",
          ],
          why: "It is written down before anyone knows if the reservation will succeed.",
        },
        {
          did: "`reservePart` finished.",
          changed: [
            "Supplier: it reserved the part.",
            "Memory: `undo` gets `cancelTechnician`, which cancels the visit.",
            "History: new Events 7 and 11, “Visit requested”.",
          ],
          why: "Again, it writes first, and only then asks for `bookTechnician`.",
        },
        {
          did: "`bookTechnician` finished.",
          changed: [
            "Technician: the visit is booked.",
            "Memory: `undo` gets `refundCard`, which refunds the charge.",
            "History: new Events 13 and 17, “Card charge requested”.",
          ],
          why: "`refundCard` goes into the list before the charge.",
        },
        {
          did: "You declined the card.",
          changed: [
            "Payment system: it charged nothing.",
            "Worker: it got an error, `Card declined`.",
            "History: new Event 19, “The charge failed”.",
          ],
          why: "The part is still reserved, and the visit is still booked.",
        },
        {
          did: "The `catch` reversed the list.",
          changed: [
            "Memory: `undo` now starts with `refundCard`, the last one in.",
            "Code: it asks for `refundCard`.",
            "History: new Event 23, “Refund requested”.",
          ],
          why: "`refundCard` is in the list even though the charge failed.",
        },
        {
          did: "`refundCard` finished.",
          changed: [
            "Payment system: no change, there was no charge to refund.",
            "Memory: `refundCard`, done. `cancelTechnician` is next.",
            "History: new Events 25 and 29, “Cancellation requested”.",
          ],
          why: "Finding nothing to undo is not an error.",
        },
        {
          did: "`cancelTechnician` finished.",
          changed: [
            "Technician: the visit is gone.",
            "Memory: `cancelTechnician`, done. `releasePart` is next.",
            "History: new Events 31 and 35, “Release requested”.",
          ],
          why: "Steps are undone from the last to the first.",
        },
        {
          did: "`releasePart` finished.",
          changed: [
            "Supplier: it released the part.",
            "Memory: `releasePart`, done. None is left.",
            "History: new Event 37, “The part was released”.",
          ],
          why: "Nothing is reserved, booked or charged any more.",
        },
        {
          did: "The code threw the error again.",
          changed: [
            "Code: `throw err` throws the same error, `Card declined`.",
            "History: new Event 41, “The repair failed”.",
          ],
          why: "Without that `throw`, the repair would show as completed.",
        },
      ],
      "lost-answer-before": [
        {
          did: "Repair 17 is about to start.",
          changed: [
            "Code: before each step, it writes down in `undo` how to undo it.",
            "Outside of Temporal: nothing is reserved, booked or charged.",
            "History: empty.",
          ],
          why: "The supplier will reserve the part, but its answer will get lost.",
        },
        {
          did: "You started the repair.",
          changed: [
            "Memory: `undo` gets `releasePart`, which releases the part.",
            "Code: only then does it ask for `reservePart`.",
            "History: new Events 1 and 5, “Reservation requested”.",
          ],
          why: "It is written down before anyone knows if the reservation will succeed.",
        },
        {
          did: "You cut the connection after the reservation.",
          changed: [
            "Supplier: it reserved the part.",
            "Worker: it got an error, `other side closed`.",
            "History: no change. Attempt 2 in 1 second.",
          ],
          why: "The reservation was made, and nobody on your side knows.",
        },
        {
          did: "Attempts 2, 3 and 4 failed.",
          changed: [
            "Supplier: no change, one reservation, thanks to the idempotency key.",
            "Worker: it got the same error every time.",
            "History: new Events 6 and 7, “The reservation failed”.",
          ],
          why: "Attempt 5 did not fit in the 10 seconds.",
        },
        {
          did: "The `catch` found `releasePart` in the list.",
          changed: [
            "Memory: `releasePart` has been in `undo` since before the reservation.",
            "Code: it asks for `releasePart`.",
            "History: new Event 11, “Release requested”.",
          ],
          why: "It is written down even though `reservePart` failed.",
        },
        {
          did: "`releasePart` finished.",
          changed: [
            "Supplier: it released the part.",
            "Memory: `releasePart`, done.",
            "History: new Event 13, “The part was released”.",
          ],
          why: "`reservePart` had failed, but the reservation existed.",
        },
        {
          did: "The code threw the error again.",
          changed: [
            "Code: `throw err` throws the same error, `other side closed`.",
            "History: new Event 17, “The repair failed”.",
          ],
          why: "The visit and the charge were never requested.",
        },
      ],
      "lost-answer-after": [
        {
          did: "Repair 17 is about to start.",
          changed: [
            "Code: it writes down how to undo each step only after it succeeds.",
            "Outside of Temporal: nothing is reserved, booked or charged.",
            "History: empty.",
          ],
          why: "The failure is the same: the supplier reserves, and its answer gets lost.",
        },
        {
          did: "You started the repair.",
          changed: [
            "Code: it asks for `reservePart` with nothing written down.",
            "Memory: `undo` is empty.",
            "History: new Events 1 and 5, “Reservation requested”.",
          ],
          why: "`releasePart` is written down only after `reservePart` succeeds.",
        },
        {
          did: "You cut the connection after the reservation.",
          changed: [
            "Supplier: it reserved the part.",
            "Worker: it got an error, `other side closed`.",
            "History: no change. Attempt 2 in 1 second.",
          ],
          why: "The reservation was made, and nobody on your side knows.",
        },
        {
          did: "Attempts 2, 3 and 4 failed.",
          changed: [
            "Supplier: no change, one reservation, thanks to the idempotency key.",
            "Worker: it got the same error every time.",
            "History: new Events 6 and 7, “The reservation failed”.",
          ],
          why: "Attempt 5 did not fit in the 10 seconds.",
        },
        {
          did: "The `catch` found the list empty.",
          changed: [
            "Memory: `undo` is still empty, because `reservePart` never succeeded.",
            "Code: it has no Activity to ask for.",
            "Supplier: no change, the part is still reserved.",
          ],
          why: "The `catch` only undoes what is in the list.",
        },
        {
          did: "The code threw the error again.",
          changed: [
            "Code: `throw err` throws the same error, `other side closed`.",
            "History: new Event 11, “The repair failed”.",
          ],
          why: "The history says the reservation failed. Nobody knows to release it.",
        },
      ],
    },
  },
  replayTest: {
    choose: "Which change do you test before deploying?",
    compare: "All three are tested with the same histories. They are compared at the end.",
    chooseHint: "If you choose another change, another run starts.",
    moments: {
      "order-first": "Change A: order the part sooner",
      "charge-first": "Change B: charge before ordering",
      "higher-price": "Change C: add 15\u00a0USD to the charge",
    },
    results: {
      "order-first": "The replay fails with both, at Event 11",
      "charge-first": "The replay fails with repair-18, at Event 17",
      "higher-price": "Only npm test fails",
    },
    preview: {
      "order-first": "Moves up",
      "charge-first": "Moves up",
      "higher-price": "Adds 15\u00a0USD",
    },
    run: "{number} of {total},",
    another: "Choose another",
    turn: "change",
    status: {
      ready: "Original code",
      tested: "npm test finished",
      replay: "replay.ts: {file}",
      passed: "ok {file}",
      failed: "FAIL {file}",
      done: "replay.ts finished",
    },
    actions: {
      ready: { label: "Run npm test with the change" },
      tested: {
        label: "Run replay.ts",
        hint: "replay.ts runs the new code against each history.",
      },
      follow: {
        wait: "Let the code reach the wait",
        step: "Let the code reach {activity}",
      },
      next: { label: "Go on with repair-18" },
      finish: { label: "Let replay.ts finish" },
      again: {
        "order-first": "Try change A",
        "charge-first": "Try change B",
        "higher-price": "Try change C",
      },
      explain: {
        label: "Read the explanation",
        hint: "npm test checks a new repair: it only failed with C. The replay checks whether the ones under way can go on, and only as far as each history got.",
      },
    },
    marks: { now: "in progress", ran: "ran", read: "matches", died: "does not match" },
    read: "matches",
    changed: "changed line",
    repairs: "17 and 18: repairs",
    closed: "no change",
    predictions: {
      "order-first": {
        ask: "Which histories does replay.ts fail with?",
        answers: [
          {
            say: "Neither",
            verdict:
              "You said “neither”. Both fail: at Event 11 they have the wait, and there the new code asks for orderPart.",
          },
          {
            say: "Only repair-17",
            verdict:
              "You said only repair-17. repair-18 fails too: it has finished, but it waited before ordering the part.",
          },
          {
            say: "Only repair-18",
            verdict:
              "You said only repair-18. repair-17 fails too: it is in the wait, and there the new code asks for orderPart.",
          },
          {
            say: "Both",
            verdict:
              "You said both, and you were right: at Event 11 they have the wait, and there the new code asks for orderPart.",
          },
        ],
      },
      "charge-first": {
        ask: "Which histories does replay.ts fail with?",
        answers: [
          {
            say: "Neither",
            verdict:
              "You said “neither”. repair-18 fails: its Event 17 is orderPart, and there the new code asks for chargeCard.",
          },
          {
            say: "Only repair-17",
            verdict:
              "You said only repair-17. It passes: its history ends at the wait. repair-18 fails: it had already ordered the part.",
          },
          {
            say: "Only repair-18",
            verdict:
              "You said only repair-18, and you were right: its Event 17 is orderPart, and there the new code asks for chargeCard.",
          },
          {
            say: "Both",
            verdict:
              "You said both. repair-17 passes: its history ends at the wait, and what follows is new work.",
          },
        ],
      },
      "higher-price": {
        ask: "Which histories does replay.ts fail with?",
        answers: [
          {
            say: "Neither",
            verdict:
              "You said “neither”, and you were right: the replay compares which steps the code asks for and their order, not their data.",
          },
          {
            say: "Only repair-17",
            verdict:
              "You said only repair-17. Both pass: its history never gets to the charge, and the replay does not compare amounts.",
          },
          {
            say: "Only repair-18",
            verdict:
              "You said only repair-18. Its Event 23 has 120 and the code asks for 135, but the replay does not compare data.",
          },
          {
            say: "Both",
            verdict:
              "You said both. The replay does not compare amounts: chargeCard is still in the same place, and that is why it matches.",
          },
        ],
      },
    },
    historyTitle: "History saved in {file}",
    historyShort: "{file}",
    events: {
      WorkflowExecutionStarted: "The repair started",
      WorkflowTaskScheduled: "The service asked for a Worker",
      WorkflowTaskStarted: "A Worker picked up the code",
      WorkflowTaskCompleted: "The Worker said what comes next",
      "ActivityTaskScheduled createQuote": "createQuote was requested",
      "ActivityTaskStarted createQuote": "A Worker picked up createQuote",
      "ActivityTaskCompleted createQuote": "createQuote finished",
      TimerStarted: "The 3-day wait started",
      WorkflowExecutionSignaled: "The approve Signal arrived",
      TimerCanceled: "The 3-day wait was canceled",
      "ActivityTaskScheduled orderPart": "orderPart was requested",
      "ActivityTaskStarted orderPart": "A Worker picked up orderPart",
      "ActivityTaskCompleted orderPart": "orderPart finished",
      "ActivityTaskScheduled chargeCard": "chargeCard was requested, with 120\u00a0USD",
      "ActivityTaskStarted chargeCard": "A Worker picked up chargeCard",
      "ActivityTaskCompleted chargeCard": "chargeCard finished",
      WorkflowExecutionCompleted: "The repair finished",
    },
    already: ["One more Event", "{count} more Events"],
    note: "Guided simulation. The histories were recorded on a real server, and the results are the ones both tests gave.",
    transcript: "Read the three runs as text, with their results",
    noScript:
      "Without JavaScript you cannot step through it. The three runs are below, told step by step.",
    stories: {
      "order-first": [
        {
          did: "Change A is still to be tested.",
          changed: [
            "Code: orderPart comes after the wait.",
            "repair-18: finished. The wait is Event 11, and orderPart is Event 17.",
            "repair-17: the same up to Event 11. It is still in the wait.",
          ],
          why: "Change A moves orderPart up, so that the part arrives sooner.",
        },
        {
          did: "You ran npm test and it passed.",
          changed: [
            "Code: orderPart is now before the wait.",
            "npm test: it expected a charge of 120 and got 120.",
            "Histories: no change. The test starts with an empty one.",
          ],
          why: "You still do not know whether the repairs under way can go on.",
        },
        {
          did: "You ran replay.ts with repair-17.",
          changed: [
            "Code: it starts from the top and asks for createQuote.",
            "History: it starts with createQuote too. Event 5 matches.",
            "Memory: price = 120. Event 7 is being read.",
          ],
          why: "No Activity runs: the result is already saved.",
        },
        {
          did: "The code reached orderPart.",
          changed: [
            "Code: it asks for orderPart.",
            "History: it has the wait in that place. Event 11 does not match.",
            "replay.ts: FAIL repair-17.json",
          ],
          why: "The replay compares step by step, and the second one is no longer the same.",
        },
        {
          did: "replay.ts went on with repair-18.",
          changed: [
            "Code: it starts from the top again.",
            "History: it is now repair-18. Event 5 matches.",
            "Memory: price = 120. Event 7 is being read.",
          ],
          why: "One history that fails does not stop the rest: all of them are tested.",
        },
        {
          did: "The code reached orderPart.",
          changed: [
            "Code: it asks for orderPart.",
            "History: the wait is there too. Event 11 does not match.",
            "replay.ts: FAIL repair-18.json",
          ],
          why: "repair-18 has finished, but it also waited before ordering the part.",
        },
        {
          did: "replay.ts finished with exit code 1.",
          changed: [
            "replay.ts: both histories failed.",
            "CI: the step fails, and the change is not deployed.",
          ],
          why: "npm test could not see it: it starts a new repair, with the new code.",
        },
      ],
      "charge-first": [
        {
          did: "Change B is still to be tested.",
          changed: [
            "Code: chargeCard comes after orderPart.",
            "repair-18: finished. orderPart is Event 17, and chargeCard is Event 23.",
            "repair-17: the same up to Event 11. It is still in the wait.",
          ],
          why: "Change B moves chargeCard up, so that no part is bought before it is paid for.",
        },
        {
          did: "You ran npm test and it passed.",
          changed: [
            "Code: chargeCard is now before orderPart.",
            "npm test: it expected a charge of 120 and got 120.",
            "Histories: no change. The test starts with an empty one.",
          ],
          why: "You still do not know whether the repairs under way can go on.",
        },
        {
          did: "You ran replay.ts with repair-17.",
          changed: [
            "Code: it starts from the top and asks for createQuote.",
            "History: it starts with createQuote too. Event 5 matches.",
            "Memory: price = 120. Event 7 is being read.",
          ],
          why: "No Activity runs: the result is already saved.",
        },
        {
          did: "The code reached the wait.",
          changed: [
            "Code: it asks for the wait.",
            "History: it has the wait, and ends there. Event 11 matches.",
            "replay.ts: ok repair-17.json",
          ],
          why: "What the code asks for next is new work: there is nothing to compare it with.",
        },
        {
          did: "replay.ts went on with repair-18.",
          changed: [
            "Code: it starts from the top again.",
            "History: it is now repair-18. Event 5 matches.",
            "Memory: price = 120. Event 7 is being read.",
          ],
          why: "Each history is tested on its own, from the start.",
        },
        {
          did: "The code reached the wait.",
          changed: [
            "Code: it asks for the wait.",
            "History: Event 11 matches. Event 12 is being read: the approval.",
          ],
          why: "repair-18 was approved: the code goes on after the wait.",
        },
        {
          did: "The code reached chargeCard.",
          changed: [
            "Code: it asks for chargeCard.",
            "History: it has orderPart in that place. Event 17 does not match.",
            "replay.ts: FAIL repair-18.json",
          ],
          why: "repair-18 already ordered the part: that step cannot change places.",
        },
        {
          did: "replay.ts finished with exit code 1.",
          changed: [
            "replay.ts: repair-17 passed and repair-18 failed.",
            "CI: the step fails, and the change is not deployed.",
          ],
          why: "Without repair-18 it would have passed: repair-17 does not get as far as that change.",
        },
      ],
      "higher-price": [
        {
          did: "Change C is still to be tested.",
          changed: [
            "Code: chargeCard charges price, the quote.",
            "repair-18: finished. chargeCard is Event 23, with 120 USD.",
            "repair-17: the same up to Event 11. It is still in the wait.",
          ],
          why: "Change C adds a 15 USD diagnostic fee to every charge.",
        },
        {
          did: "You ran npm test and it failed.",
          changed: [
            "Code: chargeCard charges price + 15.",
            "npm test: it expected a charge of 120 and got 135.",
            "Histories: no change. The test starts with an empty one.",
          ],
          why: "You still do not know whether the repairs under way can go on.",
        },
        {
          did: "You ran replay.ts with repair-17.",
          changed: [
            "Code: it starts from the top and asks for createQuote.",
            "History: it starts with createQuote too. Event 5 matches.",
            "Memory: price = 120. Event 7 is being read.",
          ],
          why: "No Activity runs: the result is already saved.",
        },
        {
          did: "The code reached the wait.",
          changed: [
            "Code: it asks for the wait.",
            "History: it has the wait, and ends there. Event 11 matches.",
            "replay.ts: ok repair-17.json",
          ],
          why: "What the code asks for next is new work: there is nothing to compare it with.",
        },
        {
          did: "replay.ts went on with repair-18.",
          changed: [
            "Code: it starts from the top again.",
            "History: it is now repair-18. Event 5 matches.",
            "Memory: price = 120. Event 7 is being read.",
          ],
          why: "Each history is tested on its own, from the start.",
        },
        {
          did: "The code reached the wait.",
          changed: [
            "Code: it asks for the wait.",
            "History: Event 11 matches. Event 12 is being read: the approval.",
          ],
          why: "repair-18 was approved: the code goes on after the wait.",
        },
        {
          did: "The code reached orderPart.",
          changed: [
            "Code: it asks for orderPart.",
            "History: Event 17 matches. Event 19 is being read: orderPart already finished.",
          ],
          why: "Nobody orders another part: the replay reads, it does not run.",
        },
        {
          did: "The code reached chargeCard.",
          changed: [
            "Code: it asks for chargeCard, with 135.",
            "History: it has chargeCard, with 120. Event 23 matches.",
            "replay.ts: ok repair-18.json",
          ],
          why: "The replay compares which steps the code asks for and their order, not their data.",
        },
        {
          did: "replay.ts finished with exit code 0.",
          changed: [
            "replay.ts: both histories passed.",
            "CI: the change is stopped anyway, because npm test failed.",
          ],
          why: "The test checks the amount. The replay checks the steps and their order.",
        },
      ],
    },
  },
  progress: {
    browser: "Saved in this browser",
    account: "Saved in your account",
    waiting: "Saved in this browser until it can be saved in your account",
    nowhere: "This browser could not keep it: it is lost when you close the page",
    expired: "Your session expired. Your progress is still saved in your account: {signIn} to see it.",
    signIn: "sign in with Google",
    enter: "Sign in to your account",
    summary: "{done} of {total} lessons completed",
    continue: "Continue: {title}",
    next: "Next: {lesson}",
    level: "Level {number} · {done} of {total} lessons completed",
    done: "Completed",
    notDone: "Not completed",
    nextUp: "Not completed · next up",
    all: "You completed all {total} lessons.",
    diploma: "See your diploma",
    path: "See the path",
    complete: "Mark the lesson as completed",
    completed: "You completed this lesson.",
    tally: "That is {done} of {total}.",
    finished: "That makes all\u00a0{total}. You can now have your diploma, with your name and the signature of Worker\u00a0B.",
    now: "Now you can",
    review: "To go on, review your own design in {lesson}.",
    reviewHere: "To go on, {section}, further up this page.",
    reviewSection: "review your own design",
    left: "{left} are left earlier on",
    leftOne: "1 is left earlier on",
    invite: "Do you study on more than one device? Sign in with Google and your progress stays in your account.",
    dismiss: "No, thanks",
    invitePrivacy: "What is kept: {privacy}.",
  },
  account: {
    signIn: "Sign in",
    yours: "Account",
    title: "Your account",
    description: "Sign in with Google to save your progress and continue on another device.",
    signedOut:
      "Without an account, your progress is saved only in this browser. Sign in with Google to save it in your account and continue on another device.",
    google: "Sign in with Google",
    goOn: "Go on without an account",
    privacy: "What is kept and how to delete it: {privacy}.",
    privacyLink: "privacy",
    noScript: "Your account needs JavaScript.",
    loading: "Looking for your account…",
    failed: "Signing in with Google did not work. Try again.",
    unreachable: "Google could not be reached. Try again in a moment.",
    unavailable: "Your account could not be loaded. Your progress is still saved in this browser.",
    retry: "Try again",
    stillUnavailable: "It still does not load. Try again in a moment.",
    progress: "Your progress",
    figure: "{count} lessons completed",
    count: "{done} of {total}",
    next: "Next up: lesson {number}, in the {level} level.",
    none: "You have not completed a lesson yet. You mark one at the end of its recap.",
    finished:
      "You completed all {total} lessons on {date}. You can now have your diploma, with your name and the signature of Worker\u00a0B.",
    levels: "By level",
    level: "Level {number}, {name}: {done} of {total} lessons completed",
    lessons: "Completed lessons",
    lessonsOrder: "Most recent first.",
    diploma: "Diploma",
    diplomaLeft: "{left} lessons to go. Once all {total} are done, Worker\u00a0B signs your diploma.",
    diplomaLeftOne: "1 lesson to go. Once all {total} are done, Worker\u00a0B signs your diploma.",
    diplomaLink: "See how it is coming along",
    session: "Session",
    signedIn: "Signed in with Google as {email}.",
    signOut: "Sign out",
    signOutHelp: "Signing out deletes the copy of your progress and the name on your diploma from this browser.",
    signOutFailed: "Signing out did not work. Try again.",
    out: "You signed out. Your progress is still saved in your account.",
    outExcept:
      "You signed out. Your progress is still saved in your account, except what had not been saved there: that is what you see below.",
    delete: "Delete my account",
    deleteTitle: "Delete your account",
    deleteLead: "This deletes your name, your email, your sessions and your progress. It cannot be undone.",
    deleteWhat:
      "This deletes your name, your email, the address of your photo, your Google ID, your sessions and your progress. Without your progress, your diploma goes back to unsigned. It cannot be undone.",
    deleteYes: "Yes, delete my account",
    deleteNo: "Cancel",
    deleted: "Your account was deleted, with all its data.",
    deleteFailed: "Your account could not be deleted. Try again.",
  },
  diploma: {
    title: "Your diploma",
    description: "What you completed in Perdura, with your name, to print or save as PDF.",
    noScript: "The diploma needs JavaScript: your progress is read from this browser.",
    loading: "Looking for your progress…",
    signed: "You completed all {total} lessons. Worker\u00a0B has signed.",
    unnamed: "You completed all {total} lessons. Type your name and Worker\u00a0B will sign.",
    left: "{left} lessons to go. You can complete them in any order: once all {total} are done, Worker\u00a0B signs.",
    leftOne: "1 lesson to go. Once all {total} are done, Worker\u00a0B signs.",
    name: "Your name, as it goes on the diploma",
    fromAccount: "It comes from your Google account. If you change it here, the change stays in this browser only.",
    kept: "Up to {longest} characters. It is saved in this browser only.",
    drawn:
      "Worker\u00a0B's signature is drawn from your name: the same name always gives the same one, and it changes if you change the name.",
    noName: "Your name is missing.",
    print: "Print or save as PDF",
    printing:
      "It fits on one landscape A4 sheet; on Letter paper, a white strip is left at the bottom. If it comes out in portrait or without the blue, choose “Landscape” and turn on “Background graphics” in the print dialog.",
    missing: "What is left",
    sheet: "Diploma: {name}",
    kind: "Diploma",
    unsigned: "Diploma · unsigned",
    states: "Perdura records that",
    completed: "completed the training {training}: {all} of Perdura.",
    underWay: "has completed {some} of the training {training}.",
    training: "“Temporal, from zero to production”",
    all: "all {total} lessons",
    some: "{done} of the {total} lessons",
    saved: "What was saved",
    levels: "{count} levels: {names}.",
    finished: "Finished on",
    notYet: "Not yet",
    status: "Status",
    whole: "Completed: {total} of {total}\u00a0lessons",
    part: "In progress: {done} of {total}\u00a0lessons",
    signature: "Signature",
    drawing: "Signature of Worker B",
    role: "Picked up from the last saved step",
    signs: "Worker\u00a0B signs once all {total} are done",
    signsNamed: "Worker\u00a0B signs once your name is here",
    legal:
      "{standing}: it is not a degree or a certification. Perdura is an independent project, not affiliated with or endorsed by Temporal Technologies. This diploma says one thing: {says}.",
    standing: "No legal or academic standing",
    says: "that this person marked all {total} lessons as completed",
    saysPart: "how many lessons this person marked as completed",
  },
  privacyLink: "Privacy",
  privacyPage: {
    title: "Privacy",
    description: "What Perdura keeps, where and what for, and how to delete it.",
    lead: "Perdura can be read in full without an account. If you sign in with Google, it keeps who you are and which lessons you completed.",
    without: "Without an account",
    withoutText:
      "The lessons you mark as completed are saved in this browser, in its local storage, and never leave your device. The site sets no cookies.",
    tab: "While the tab is open, the browser also remembers what you chose in the questions and what you went through in the simulators. Closing it erases that.",
    name: "The name you type for your diploma also stays in this browser only, whether you have an account or not. The site never receives it and never puts it in a page address.",
    with: "With an account",
    asked: "Google is asked only for the scopes {scopes}: who you are, your email, your name and your photo.",
    stored: "The site keeps:",
    items: [
      "your name and your email, and whether Google verified that email",
      "the address of your photo at Google",
      "your Google ID",
      "when your account was created, when it last changed and when you last signed in",
      "your sessions: a code for each one, when it started, when it was last updated and when it expires",
      "the lessons you completed, with their date",
    ],
    cookies:
      "A cookie keeps you signed in: it expires after 7 days and is renewed while you use the site. While you sign in, another cookie, encrypted, keeps for 10 minutes what is needed to receive Google's answer.",
    photo: "Your account page shows your photo: your browser asks Google for it directly.",
    purpose:
      "All the rest is there so that your progress follows you to another device. Your name is also filled in on your diploma for you.",
    not: "What is not kept",
    notItems: [
      "your IP address or your browser",
      "Google's tokens: the site never does anything at Google on your behalf",
      "anything for advertising: the site has no ads and no analytics",
    ],
    where: "Where",
    whereText: "In a Neon Postgres database. The site is hosted on Vercel.",
    delete: "How to delete it",
    deleteText:
      "In {account}, “Delete my account” immediately deletes your user record, your sessions, your link to Google and your progress. It cannot be undone.",
    deleteHere:
      "When you sign out or delete the account, this browser also deletes its copy of your progress and the name on your diploma. If your session expires, it deletes them the next time you open a page with your progress, and notes that it expired so that it can tell you. That note goes away when you sign in or choose “Go on without an account”.",
    deleteLeft:
      "Lessons that never reached your account stay in the browser, so that you do not lose them. If you delete the account, they are deleted too. What was saved without an account goes away when you clear the site's data in your browser.",
    accountLink: "your account",
    who: "Who runs it",
    whoText:
      "Perdura is an independent, open source project: it is not a company and it is not affiliated with Temporal Technologies. For any question about your data, open an issue in {repository}.",
    repository: "its GitHub repository",
    reviewed: "Reviewed on {date}.",
  },
};
