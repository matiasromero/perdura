import type { PathText } from "./lessons";

export const pathEn: PathText = {
  levels: {
    orient: { name: "Get your bearings", outcome: "Decide whether a problem needs Temporal." },
    build: { name: "Build", outcome: "Run a Workflow and explain what it did." },
    endure: { name: "Endure", outcome: "Survive failures without duplicating effects." },
    wait: { name: "Wait", outcome: "Model flows that take days, people and messages." },
    change: { name: "Change", outcome: "Modify code while executions are running." },
    operate: { name: "Operate", outcome: "Deploy, monitor and recover in production." },
    design: { name: "Design", outcome: "Define the architecture for several teams." },
  },
  lessons: {
    "half-finished-process": {
      title: "The flow that stops halfway",
      summary: "Coordinating several steps means saving how far each case got.",
      outcome: "recognize what is lost when a multi-step flow is cut short.",
    },
    "durable-execution": {
      title: "Durable Execution on one screen",
      summary: "The code continues because its progress was recorded outside the process.",
      outcome: "explain where state lives when a Worker dies and what runs again.",
    },
    "who-does-what": {
      title: "Who does what",
      summary: "The Client asks, the Temporal Service records and hands out work, the Worker runs it.",
      outcome: "tell where your code runs and what the service keeps.",
    },
    "when-not-to-use-temporal": {
      title: "When not to use Temporal",
      summary: "The tool depends on the steps, the waiting and the cost of losing state.",
      outcome: "choose between a function, a queue, a cron job and a Workflow.",
    },
    "first-workflow": {
      title: "Your first Workflow",
      summary: "A local server, a Worker and a Client are enough to start.",
      outcome: "run a Workflow on your machine.",
    },
    "workflows-and-activities": {
      title: "The Workflow decides, the Activity acts",
      summary: "Separating coordination from effects shapes the whole design.",
      outcome: "decide which code belongs in a Workflow and which in an Activity.",
    },
    "read-an-event-history": {
      title: "Read an Event History",
      summary: "Every step leaves a trace that explains the execution.",
      outcome: "read a history and say what finished and what is waiting.",
    },
    "workflow-id": {
      title: "Workflow Id: the name of each case",
      summary: "A business Id prevents two open executions of the same case.",
      outcome: "choose a Workflow Id that prevents duplicates.",
    },
    "replay-and-determinism": {
      title: "Replay and determinism",
      summary: "The code must ask, in the same order, for the steps already in the history.",
      outcome: "spot a change that would break a running execution.",
    },
    timeouts: {
      title: "Timeouts answer different questions",
      summary: "Each timeout limits a different wait.",
      outcome: "choose the timeout that matches each failure.",
    },
    retries: {
      title: "Retry or give up",
      summary: "Transient errors are retried, permanent ones stop.",
      outcome: "configure retries without insisting on errors that cannot be fixed.",
    },
    idempotency: {
      title: "Idempotency: the effect that happens once",
      summary: "An Activity can run more than once even if its effect already happened.",
      outcome: "write Activities that can repeat without duplicating their effect.",
    },
    heartbeat: {
      title: "Heartbeat: long work with signs of life",
      summary: "With its timeout, a Heartbeat detects crashes early; with an argument, it saves progress.",
      outcome: "resume a long task from where it stopped.",
    },
    saga: {
      title: "Saga: undo in order",
      summary: "Every step with an effect records how to compensate for it.",
      outcome: "undo a flow that failed halfway.",
    },
    "durable-timers": {
      title: "Sleep for three days",
      summary: "A durable Timer does not occupy a process while it waits.",
      outcome: "replace a cron job and a status column with a wait in the code.",
    },
    "signal-query-update": {
      title: "Signal, Query and Update",
      summary: "The choice depends on whether you write, read or need an answer.",
      outcome: "communicate with a running Workflow.",
    },
    "cancel-or-terminate": {
      title: "Canceling is not terminating",
      summary: "Canceling lets the code clean up; terminating closes it without warning.",
      outcome: "stop an execution without leaving effects half done.",
    },
    schedules: {
      title: "Schedules: a cron job you can operate",
      summary: "Overlap and catch-up are explicit decisions.",
      outcome: "schedule recurring work and pause it without surprises.",
    },
    "child-workflows": {
      title: "Parallel first, Child Workflow later",
      summary: "A Child Workflow is justified by limits, lifecycle or a different owner.",
      outcome: "decide whether a part deserves its own Workflow.",
    },
    "continue-as-new": {
      title: "Workflows without an end",
      summary: "Continue-As-New carries on with the same Id and a new history.",
      outcome: "sustain a Workflow that never finishes.",
    },
    "test-days-in-seconds": {
      title: "Test three days in seconds",
      summary: "The test environment can skip time.",
      outcome: "test long waits without waiting.",
    },
    "replay-in-ci": {
      title: "Replay in CI",
      summary: "Real histories reveal incompatible changes before you deploy.",
      outcome: "stop a change in CI that would break running executions.",
    },
    patching: {
      title: "Patching: two paths in one codebase",
      summary: "A patch separates executions that already went past a point from those that did not, and is removed later.",
      outcome: "change a Workflow without breaking the executions already open.",
    },
    "worker-versioning": {
      title: "Worker Versioning",
      summary: "Each execution can be tied to a version of the Worker.",
      outcome: "deploy a new version and direct executions to it.",
    },
    "recover-from-a-bad-deploy": {
      title: "Come back from a bad deploy",
      summary: "First stop the damage; then choose to go back, fix or Reset.",
      outcome: "recover executions after a mistake in production.",
    },
    "cloud-or-self-hosted": {
      title: "Cloud or self-hosted",
      summary: "The main difference is which part your team operates.",
      outcome: "compare both options by what your team can operate.",
    },
    "production-workers": {
      title: "Workers ready for production",
      summary: "Redundancy, graceful shutdown and separation by Task Queue.",
      outcome: "deploy Workers without cutting off work in progress.",
    },
    "first-five-alerts": {
      title: "The first five alerts",
      summary: "Start with what stops executions.",
      outcome: "define the first alerts for a system that uses Temporal.",
    },
    "find-and-follow": {
      title: "Find and follow an execution",
      summary: "Search Attributes, logs and traces answer different questions.",
      outcome: "find one customer's execution and follow what happened.",
    },
    bottlenecks: {
      title: "Where the bottleneck is",
      summary: "Pollers, slots, machine or supplier: the delay sits in the narrowest link.",
      outcome: "know whether to add Workers or change their configuration.",
    },
    "data-size-and-privacy": {
      title: "Data: size and privacy",
      summary: "Whatever enters the history is stored, takes space and can be read.",
      outcome: "decide which data goes into the history and which is encrypted.",
    },
    "namespaces-and-task-queues": {
      title: "Namespaces, Task Queues and owners",
      summary: "A Namespace separates who sees and touches executions; a Task Queue, which Workers run them.",
      outcome: "divide Namespaces and Task Queues between teams.",
    },
    nexus: {
      title: "Nexus: contracts between teams",
      summary: "One team offers operations without exposing its Workflows.",
      outcome: "connect Workflows owned by different teams.",
    },
    volume: {
      title: "Volume without overwhelming anyone",
      summary: "A limit protects the supplier, Fairness each customer and Priority what is urgent.",
      outcome: "share capacity when demand exceeds what is available.",
    },
    "architecture-review": {
      title: "Review an architecture",
      summary: "You defend a design by saying what fails, what it costs and who answers for it.",
      outcome: "review a design that uses Temporal and find its weak points.",
    },
  },
};
