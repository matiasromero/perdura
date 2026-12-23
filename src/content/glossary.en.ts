import type { TermId } from "./glossary";

// Backticks mark code.
export const glossaryEn: Record<TermId, { definition: string }> = {
  "action": {
    definition:
      "Temporal Cloud's billing unit: one billable operation, such as starting a Workflow or a Timer, scheduling or retrying an Activity, a Signal, a Query, or a Heartbeat that reaches the service. Steps count, not waiting time. Each Namespace starts with 500 Actions per second.",
  },
  "activity": {
    definition:
      "An ordinary function that does outside work: it calls another API, writes to a database, sends a message. Usually a Workflow requests it and a Worker runs it. The service saves its result and, by default, retries it from the start if it fails.",
  },
  "attempt": {
    definition:
      "One run of an Activity on a Worker. Start-To-Close limits each attempt; if one fails or times out, the Retry Policy may schedule another. The number starts at 1 (`activityInfo().attempt`), and an expired attempt can keep running while the next one starts.",
  },
  "auto-upgrade": {
    definition:
      "A Worker Versioning behavior: an Auto-Upgrade execution moves to the new version (the Current Version, or the Ramping Version for its share) on its next task, and the new code replays its history. Changes at points it already passed still need patching.",
  },
  "backfill": {
    definition:
      "An operation on a Schedule: it starts now everything the Schedule would have started in a time range you give, for example while it was paused or before it existed. With BufferAll it starts them one at a time; with AllowAll, all at once. With the CLI, if you set no `--overlap-policy`, it uses Skip and can leave starts out.",
  },
  "backoff": {
    definition:
      "How the wait between retries grows. Each wait is `initialInterval` times `backoffCoefficient` raised to the number of retries, capped at `maximumInterval`. With the defaults (1 s, 2 and 100 s), the waits are 1, 2, 4, 8, 16, 32, 64 and then 100 s each.",
  },
  "build-id": {
    definition:
      "The name of one build of your Worker code (`buildId`). Together with the Worker Deployment name, it identifies one version in Worker Versioning. Use the image tag or commit, never `latest`: two builds with the same Build ID in a Worker Deployment are one version.",
  },
  "cancel": {
    definition:
      "Asking a Workflow Execution to stop. Your code gets the request as an error at the `await` where it waits, and can clean up or compensate before closing. It needs a Worker to run the code: it does not work on a stuck execution.",
  },
  "child-workflow": {
    definition:
      "A Workflow Execution that another Workflow, the parent, starts in the same Namespace, with its own Workflow Id and Event History. It is not faster: use it when a part needs its own history or Id, must outlive the parent, or belongs to another team.",
  },
  "client": {
    definition:
      "The SDK object your application uses to talk to the Temporal Service: it starts executions, waits for their result, sends them Signals, Queries and Updates, and lists them. It only needs the service, not a Worker: once the execution is requested, it can leave.",
  },
  "codec-server": {
    definition:
      "Your own HTTP server that runs your Payload Codec, so the Web UI and the CLI can decode the Payloads they show; the Temporal Service never gets the keys. Whoever can call it can decrypt: beyond localhost, it must check who asks and, with `X-Namespace`, for which Namespace.",
  },
  "compensation": {
    definition:
      "The opposite action that undoes a step's effect in another system: release a reservation, cancel an appointment, refund a charge. It is another Activity, not a rollback: it leaves its own trace, and it must cope with running again and with finding nothing to undo.",
  },
  "continue-as-new": {
    definition:
      "Closes the current run and opens another with the same Workflow Id, a new Run Id and a fresh Event History, which gets the state you hand it as its argument. It is a normal close, for long Workflows or ones with an endless loop, before the history limit.",
  },
  "current-version": {
    definition:
      "The version of a Worker Deployment that gets new executions and Auto-Upgrade ones, except the share of the Ramping Version. You choose it with the CLI, and going back is choosing another; without one, those executions go to unversioned Workers.",
  },
  "default-retry-policy": {
    definition:
      "The Retry Policy an Activity gets when the code sets none: 1 s before the first retry, each wait doubling, capped at 100 times the first (100 s), no attempt limit, no non-retryable error types. A partial policy fills omitted fields this way.",
  },
  "determinism": {
    definition:
      "Workflow code is deterministic when, given the same input, it asks for the same steps in the same order; replay needs it. You can change a step's data or options, but, without versioning, not add, remove or reorder steps that open executions already passed.",
  },
  "development-server": {
    definition:
      "A local Temporal Service for development, which the CLI starts with `temporal server start-dev`: a single program with the service and the Web UI, at `localhost:7233` and `http://localhost:8233`. It keeps everything in memory unless you pass `--db-filename`. Not for production.",
  },
  "durable-execution": {
    definition:
      "A flow goes on where it stopped after a crash. Temporal records each step in the Event History, outside the process that runs your code. If the Worker dies, another one replays that history and continues; steps whose result was saved do not run again.",
  },
  "event": {
    definition:
      "A fact the Temporal Service records in an execution's Event History, such as an Activity requested or a Timer fired. Each Event has a number (its position, from 1), a time and a type whose name usually tells whether it opens or closes a step.",
  },
  "event-history": {
    definition:
      "The list of Events of one execution, kept by the Temporal Service. New Events are added at the end; earlier ones never change. A Worker goes through it in replay to resume the Workflow; you read it to see what happened.",
  },
  "event-history-limit": {
    definition:
      "The maximum size of one Event History: 51,200 Events or 50 MB. The service logs a warning from 10,240 Events or 10 MB and, past the limit, terminates the execution. A Workflow that never ends uses Continue-As-New to move on to a new history.",
  },
  "execution-status": {
    definition:
      "The state of a Workflow Execution. Open: Running (and Paused, in Pre-release). Closed: Completed, Failed, Canceled, Terminated, TimedOut or ContinuedAsNew. You filter by it with the `ExecutionStatus` Search Attribute. On a cancellation, your code decides whether it closes as Canceled or Completed, except in Java.",
  },
  "fairness": {
    definition:
      "A way to share a Task Queue: each task carries a `fairnessKey`, such as the customer, and the queue alternates between keys according to their `fairnessWeight` (1 by default). It is off until you turn it on, and Temporal Cloud charges for it separately.",
  },
  "heartbeat": {
    definition:
      "A message an Activity sends to the Temporal Service while it works. It says the Worker is alive, which the service checks only with a Heartbeat Timeout, and it can carry details, such as the last block done, that the next attempt reads to resume.",
  },
  "heartbeat-timeout": {
    definition:
      "The longest the Temporal Service waits between two Heartbeats of an Activity. Each Heartbeat that arrives restarts the count; if it runs out, the attempt fails and the Retry Policy decides. If missing, it is disabled, and a dead Worker is noticed only at Start-To-Close.",
  },
  "high-availability": {
    definition:
      "Temporal Cloud features that add a replica to a Namespace: in another region, in another cloud provider or, in Public Preview, in the same region. With the replica in another region or cloud, the Namespace keeps running when a whole region goes down. One replica is active and the other receives the changes; on a failover, Temporal Cloud switches to the other. The Namespace's usage costs twice as much.",
  },
  "history-shard": {
    definition:
      "One of the parts a Temporal Service divides executions into: each execution goes to a shard by its Namespace and Workflow Id, and a shard does one database operation at a time. The count (`numHistoryShards`) is fixed at the first start and cannot be changed later. The documentation recommends starting with 512.",
  },
  "idempotency": {
    definition:
      "Repeating an operation has the same effect as doing it once. Temporal keeps a single result per Activity, but its code can run again after the effect happened, for example if the Worker dies before reporting. That is why Activities should be idempotent.",
  },
  "idempotency-key": {
    definition:
      "An identifier every attempt sends, unchanged, to the system that receives the request, so it can detect the duplicate and not repeat the effect. That system enforces it. It comes from something stable, such as business data or the Run Id plus the Activity Id.",
  },
  "list-filter": {
    definition:
      "The SQL-like condition on Search Attributes, such as `WorkflowType = 'repairWorkflow' AND ExecutionStatus = 'Running'`, that returns the matching executions of one Namespace. The CLI takes it with `--query` to list or count executions, or to cancel, terminate, reset or delete many at once.",
  },
  "namespace": {
    definition:
      "A unit of isolation in the Temporal Service: each Namespace has its own executions, Task Queues, Workflow Ids and Retention Period, and permissions are set per Namespace. If you pick none, `default` is used.",
  },
  "nexus": {
    definition:
      "A Temporal feature for calling another team's operations through a Nexus Endpoint, with a contract of name, input and output, without knowing which Workflow or Task Queue serves them. It works across Namespaces. A handler in that team's Worker serves them.",
  },
  "nexus-endpoint": {
    definition:
      "A reverse proxy, run by the Temporal Service, that takes each Nexus call to a target Namespace and Task Queue, where the other team's Worker asks for work. The caller knows only its name, so that team can change what is behind it.",
  },
  "non-retryable-error": {
    definition:
      "A failure that stops the retries at once. The Activity marks it with `ApplicationFailure.nonRetryable`, or the caller lists its `type` in `nonRetryableErrorTypes`. Use it only for what waiting cannot fix; if you catch it and throw another `Error`, the mark is lost.",
  },
  "nondeterminism-error": {
    definition:
      "The error a Worker reports when, during replay, the Workflow code asks for a different step from the one at that place in the Event History. The Workflow Task fails and, by default, is retried: the execution stays open, stuck until compatible code runs.",
  },
  "overlap-policy": {
    definition:
      "A Schedule's rule for when a start is due and the previous execution is still open: Skip (the default) drops the start; BufferOne, BufferAll, CancelOther, TerminateOther and AllowAll wait, cancel, terminate or start anyway. It also governs what is caught up after an outage.",
  },
  "parent-close-policy": {
    definition:
      "What the Temporal Service does to a Child Workflow when its parent closes: `TERMINATE` (the default) terminates it, `REQUEST_CANCEL` asks it to cancel and `ABANDON` lets it go on. Each child has its own. It does not cover a child that has not started yet.",
  },
  "patching": {
    definition:
      "A way to change Workflow code while executions are open: `if (patched('id'))` keeps the old path next to the new one, and a marker in the Event History records which one each execution took. The old path is removed later, in two more deploys.",
  },
  "payload": {
    definition:
      "Temporal's unit of application data: one value, such as an argument or result of a Workflow, Activity, Signal, Update or Query, as bytes plus metadata that says how it was encoded. It is what a Payload Codec transforms and what the size limit measures.",
  },
  "payload-codec": {
    definition:
      "Your code that transforms Payloads to and from the Temporal Service (`encode` and `decode`), usually to encrypt or compress them. It goes in the Client and the Worker: each process encodes only what it sends. With encryption, the service stores bytes it cannot read.",
  },
  "payload-converter": {
    definition:
      "The part of the SDK that converts each value, such as an argument or a result, into a Payload and back. By default it uses JSON for almost everything; a custom one is for types JSON cannot carry, such as `BigInt`. It runs inside the Workflow sandbox, so it cannot call other services: encryption comes after it, in a Payload Codec.",
  },
  "payload-size-limit": {
    definition:
      "The cap on application data: 2 MB by default for the Payloads of one request (all arguments of a start together, or one Activity result) and 4 MB per gRPC message, such as a Workflow Task's response. Measured after the Payload Codec.",
  },
  "pinned": {
    definition:
      "A Worker Versioning behavior: a Pinned execution runs to the end on the version where it started, so a new deploy cannot break its replay. That version needs Workers until its Pinned executions finish. It moves only if you move it (`temporal workflow update-options`).",
  },
  "poller": {
    definition:
      "The part of a Worker that asks a Task Queue for tasks, with a request that stays waiting (a long poll); when it gets one, it hands it to a free slot. More pollers do not add capacity: with no free slot, the Worker does not ask for tasks. With Poller Autoscaling, the Worker adjusts how many it has: by default, between 1 and 100 per task type.",
  },
  "polling": {
    definition:
      "How a Worker gets work: it connects to the Temporal Service, asks a Task Queue for tasks and receives one when there is one. That is why the Worker opens no ports and only asks for work when it has capacity.",
  },
  "priority": {
    definition:
      "A number from 1 to 5 (`priorityKey`) that orders the tasks of a Task Queue: 1 leaves first, a task without `priorityKey` gets 3, and an Activity inherits its Workflow's. The order is strict within each partition of the queue; across partitions it is only close.",
  },
  "query": {
    definition:
      "A message that reads a Workflow Execution's state without changing it. A Worker answers it from the state in its memory; it writes nothing to the Event History and its handler cannot block. It also works on closed executions, except terminated ones.",
  },
  "ramping-version": {
    definition:
      "An optional version of a Worker Deployment that gets a percentage of new executions and Auto-Upgrade ones, chosen by their Workflow Id; the rest go to the Current Version. A low percentage limits a bug's reach, but if its Workers go down, Current Version tasks can wait too.",
  },
  "replay": {
    definition:
      "How a Worker rebuilds a Workflow's state: it runs the Workflow code from the first line and, for each step already in the Event History, takes the saved result instead of doing it again. Each step the code asks for is checked against the history.",
  },
  "reset": {
    definition:
      "Terminates the Workflow Execution, if it is still open, and creates another with the same Workflow Id that copies the Event History up to a Worker turn you choose. From there the code runs again: it repeats what came after and undoes nothing outside.",
  },
  "retention-period": {
    definition:
      "How long the Temporal Service keeps a closed execution and its Event History before deleting them. It is set per Namespace: 1 to 90 days on Temporal Cloud, 24 hours on the development server. Save elsewhere whatever you need for longer.",
  },
  "retry": {
    definition:
      "Running an Activity again when an attempt fails or times out. The Temporal Service schedules each new attempt following the Retry Policy, and the attempt runs the whole Activity from its first line. Activities are retried by default; Workflow Executions are not.",
  },
  "retry-policy": {
    definition:
      "The settings that decide when a failed Activity is retried: `initialInterval`, `backoffCoefficient`, `maximumInterval`, `maximumAttempts` and `nonRetryableErrorTypes`. The Temporal Service keeps it, counts attempts and waits, so the count survives a Worker crash. Workflows have none by default.",
  },
  "run-id": {
    definition:
      "The unique identifier the service generates for each execution. One Workflow Id can have several executions over time (through Continue-As-New, Reset or retries), each with its own Run Id. Store the Workflow Id: it leads you to the latest one.",
  },
  "saga": {
    definition:
      "A pattern for steps across systems that share no transaction: each step with an effect registers its compensation before it acts and, if something fails, the Workflow runs the compensations in reverse order and throws the error again. It gives eventual consistency, not atomicity.",
  },
  "schedule": {
    definition:
      "A Temporal Service object, with its own Id, that starts Workflow Executions. It keeps when to start, what to do if the previous one is still open and what to catch up after an outage. You pause, trigger or backfill it without touching code.",
  },
  "schedule-to-close-timeout": {
    definition:
      "The longest a whole Activity Execution may take, counting every attempt and the waits between them. When it runs out, the Activity times out and no further attempt is scheduled. By default there is no limit: a failing Activity can be retried without end.",
  },
  "schedule-to-start-timeout": {
    definition:
      "The longest an Activity Task may wait in the Task Queue for a Worker, counted for each attempt. When it runs out, the Activity times out and is not retried. It is rarely worth setting: watching that wait with a metric is usually better.",
  },
  "search-attribute": {
    definition:
      "A named, typed field the Temporal Service indexes for each execution, so you can find executions with a List Filter. Custom ones must exist before use; the Client sets them at start and the Workflow can change them. Stored unencrypted: keep personal data out.",
  },
  "self-hosted": {
    definition:
      "Running Temporal with your own team operating the Temporal Service and its database (PostgreSQL, MySQL or Cassandra; SQLite only for development): deploying, backing up, upgrading and securing it. It is open source. The alternative is Temporal Cloud.",
  },
  "signal": {
    definition:
      "An asynchronous message that writes to an open Workflow Execution. The sender gets no answer: the call returns when the Temporal Service saves it in the Event History, even with no Worker running. Sent to a closed execution, it fails.",
  },
  "signal-with-start": {
    definition:
      "A Client call (`signalWithStart`) that sends a Signal to the running execution with the Workflow Id you give or, if there is none, starts one and sends it the Signal. It is atomic, unlike Update-With-Start.",
  },
  "slot": {
    definition:
      "A unit of a Worker's capacity: each Task it runs holds one slot until it ends, and the Worker asks for work only with a free one. By default, TypeScript SDK 1.28 gives 40 slots for Workflow Tasks and 100 for Activities.",
  },
  "standalone-activity": {
    definition:
      "An Activity a Client starts directly, without a Workflow: it is queued, a Worker runs it, it is retried and you look it up by its Activity Id. It is for a single background step, now or later. Each retry starts from the top.",
  },
  "start-to-close-timeout": {
    definition:
      "The longest one Activity attempt may run; it is how the service notices a crashed Worker. When it runs out, the attempt fails and may be retried, but its code keeps running. Unset, it takes the Schedule-To-Close value; one of the two is required.",
  },
  "task-queue": {
    definition:
      "The queue in the Temporal Service where tasks wait for a Worker. The Client names it when starting an execution, the Worker when it starts. It is created as soon as someone names it: if the names differ, there is no error, only waiting.",
  },
  "temporal": {
    definition:
      "A platform that records how far each flow of your application got, so it goes on after a crash. It has two parts: the Temporal Service, which records and hands out work, and your Workers, which run your code.",
  },
  "temporal-cli": {
    definition:
      "Temporal's command-line tool, the `temporal` program. You use it to start executions, see their state and history (`temporal workflow describe`, `temporal workflow show`) and manage the service. It also includes a development server, `temporal server start-dev`.",
  },
  "temporal-cloud": {
    definition:
      "The Temporal Service run by Temporal in the cloud: the company handles the database, upgrades, replication and availability, and charges for Actions and storage. Your Workers stay on your machines and run your code.",
  },
  "temporal-sdk": {
    definition:
      "The open-source library you add to your application to use Temporal in your language. With it you write Workflows and Activities, create the Client and start Workers. In TypeScript it is the `@temporalio/*` packages, released with the same version.",
  },
  "temporal-service": {
    definition:
      "The part of Temporal that keeps each execution's Event History, counts time and puts tasks on the Task Queues. It is the Temporal Server plus its database. It neither has nor runs your code: your Workers do.",
  },
  "terminate": {
    definition:
      "Closing a Workflow Execution at once from outside. The service writes the last Event, `WorkflowExecutionTerminated`, with the reason; your code never finds out and cleans up nothing, so whatever was reserved stays reserved. It is the fallback for what cannot handle a cancellation.",
  },
  "timeout": {
    definition:
      "A limit on how long the Temporal Service waits for something, because it does not see your process. An Activity has four (Schedule-To-Start, Start-To-Close, Schedule-To-Close and Heartbeat) and a Workflow three. A timeout does not stop running code: an expired attempt can keep going.",
  },
  "timer": {
    definition:
      "A durable wait the Workflow asks the Temporal Service for, for example with `sleep`. The service keeps when it fires and, at that time, the Workflow goes on with any Worker; meanwhile no process of yours waits. The duration is a minimum.",
  },
  "update": {
    definition:
      "A synchronous message that changes something in a Workflow Execution and tells you how it went: the sender can wait for a Worker to run the handler and get its result or its error. A validator can reject it before it enters the Event History.",
  },
  "update-with-start": {
    definition:
      "A call that sends an Update and, if needed, starts the Workflow Execution, in one round trip. It requires a Workflow Id Conflict Policy. Unlike Signal-With-Start, it is not atomic: with no Worker, the execution starts anyway and the Update may never arrive.",
  },
  "web-ui": {
    definition:
      "Temporal's web page to see your executions: their state, Event History, pending Activities and the line where the code waits (Call Stack). From there you can also cancel, terminate or reset them. It ships with the CLI and with Temporal Cloud.",
  },
  "worker": {
    definition:
      "A program of yours that stays on, has your code and runs your Workflows and Activities. It asks a Task Queue for tasks, runs them and returns results to the service. It may die at any moment; another Worker on that queue can go on.",
  },
  "worker-deployment": {
    definition:
      "The group of versions of a service's Workers, under one name, `deploymentName`: each version is that name plus a Build ID. You choose its Current Version and, if you want, a Ramping Version; the Build ID sets of older tutorials are another system.",
  },
  "worker-versioning": {
    definition:
      "A way to deploy Workflow changes in which each Worker declares its version (Worker Deployment name and Build ID) and the Temporal Service decides which version serves each execution. Pinned executions finish on the version they started on. The documentation recommends it over patching by default.",
  },
  "workflow": {
    definition:
      "The code that decides the steps of a flow and their order: what comes next, whether it is worth doing, how long to wait. It runs isolated and must take the same steps on every replay; it asks an Activity for any outside work.",
  },
  "workflow-execution": {
    definition:
      "One run of a Workflow, with its arguments, its Workflow Id, its Run Id and its own Event History. It stays open while it moves on or waits, even for years, and closes with a final Event such as `WorkflowExecutionCompleted` or `WorkflowExecutionFailed`.",
  },
  "workflow-execution-timeout": {
    definition:
      "A limit on how long a Workflow Execution may stay open, counting retries and Continue-As-New. By default there is none. When it runs out, the service closes the execution as TimedOut without running more of your code; for business deadlines, use a Timer.",
  },
  "workflow-id": {
    definition:
      "The name you give an execution when you start it, usually built from a piece of your business data, such as `repair-17`. A Namespace allows only one open execution with each Workflow Id; by default, a second start with the same Id fails.",
  },
  "workflow-id-conflict-policy": {
    definition:
      "A start option (`workflowIdConflictPolicy`) that decides what happens when a start uses the Workflow Id of an execution that is still open: `FAIL` (the default) returns an error, `USE_EXISTING` returns the open one, and `TERMINATE_EXISTING` terminates it and starts another.",
  },
  "workflow-id-reuse-policy": {
    definition:
      "A start option (`workflowIdReusePolicy`) that decides whether a new execution may use a Workflow Id whose previous execution already closed. `ALLOW_DUPLICATE` is the default; the others are `ALLOW_DUPLICATE_FAILED_ONLY` and `REJECT_DUPLICATE`. It only sees closed executions the Namespace still keeps.",
  },
  "workflow-task": {
    definition:
      "A turn in which a Worker runs the Workflow code up to its next wait and tells the service what comes next. It leaves `WorkflowTask...` Events in the history. If it fails, the service retries it and the execution stays open without moving on.",
  },
};
