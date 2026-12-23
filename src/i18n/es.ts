export const es = {
  languageName: "Español",
  languageNav: "Idioma",
  mainNav: "Principal",
  skip: "Ir al contenido",
  title: "Perdura: aprendé Temporal de cero a producción",
  description:
    "Sitio independiente para aprender Temporal.io en español e inglés, con ejemplos en TypeScript que podés romper.",
  headline: ["El proceso muere.", "El trabajo sigue."],
  home: {
    // What Temporal is, for someone who has never heard of it: in Spanish,
    // "temporal" is a common word too. Then what this site is.
    lead: "Temporal (temporal.io) es una plataforma open source que guarda cada paso de tu código fuera del proceso. Si el proceso muere, otro sigue desde el último paso guardado.",
    site: "Acá lo aprendés practicando, de cero a producción: elegís qué romper en simuladores y ejemplos, y mirás qué pasa. Gratis, en español y en inglés.",
    // The first lesson, by its title: its number would read as a version.
    start: "Empezar: {title}",
    // The crash of lesson 0.2, only during the wait. What is not here, the
    // home page takes from the lesson's simulator.
    simulator: {
      predictions: {
        home: {
          ask: "Si matás el proceso ahora, ¿se crea otro presupuesto?",
          answers: [
            {
              say: "Sí",
              verdict: "Predijiste que sí. No se crea otro: ya estaba guardado, fuera del proceso.",
            },
            {
              say: "No",
              verdict:
                "Predijiste que no, y así fue: el resultado ya estaba guardado, fuera del proceso.",
            },
          ],
        },
      },
      actions: {
        kill: {
          label: "Matar el proceso",
          hint: "El proceso deja de ejecutar el código y pierde su memoria.",
        },
        start: {
          label: "Iniciar otro proceso, 3\u00a0días después",
          hint: "El proceso nuevo le pide a Temporal el trabajo pendiente.",
        },
        explain: {
          label: "Ver el simulador completo",
          hint: "Matalo en otro momento: a veces un paso sí se repite.",
        },
      },
      stories: {
        home: [
          {
            did: "Un taller creó un presupuesto y ahora espera.",
            changed: [
              "Código: crea el presupuesto, espera 3 días y avisa al cliente.",
              "Worker: el proceso A está en la línea 2, la espera.",
              "Historial: ya tiene el presupuesto, en el Event 7.",
            ],
          },
          {
            did: "Mataste el proceso.",
            changed: [
              "Worker: A murió en la línea 2, la espera.",
              "Memoria: se perdió quote = 'quote-17'.",
              "Historial: igual.",
            ],
            why: "El historial está en Temporal, no en el proceso.",
          },
          {
            did: "Pasaron 3 días y arrancó otro proceso.",
            changed: [
              "Código: el Worker B empieza por la línea 1, createQuote.",
              "Historial: nuevo Event 12. Se lee el Event 7.",
              "Memoria: quote = 'quote-17', otra vez.",
            ],
            why: "No se crea otro presupuesto: el resultado ya estaba guardado.",
          },
          {
            did: "El código llegó a la espera.",
            changed: [
              "Código: la línea 2, la espera, se lee del historial.",
              "Historial: se lee el Event 12.",
            ],
            why: "No empieza otra espera. Volver a correr el código leyendo lo guardado se llama replay.",
          },
          {
            did: "El código llegó a remindCustomer.",
            changed: [
              "Código: el Worker B ejecuta la línea 3, remindCustomer.",
              "Historial: nuevo Event 16, “Se pidió avisar al cliente”.",
            ],
            why: "No estaba en el historial: es trabajo nuevo.",
          },
        ],
      },
      historyTitle: "Historial: los pasos que Temporal guardó",
      // The one place that names the Worker for what it is.
      note: "Temporal guarda este historial fuera de tu proceso, al que llama Worker. Se grabó en un servidor real, con el tiempo comprimido.",
      transcript: "Leer la simulación como texto, con su final",
    },
    // Lessons 0.1 and 0.4, side by side.
    compare: {
      title: "Tu cola y un cron, o tres líneas",
      lead: "La misma reparación, escrita de las dos maneras.",
      usual: "Con una cola y un cron",
      steps: [
        { by: "Job en una cola", text: "Crea el presupuesto.", note: "status = 'quoted'" },
        {
          by: "Cron, cada hora",
          text: "Busca los presupuestos que ya cumplieron tres días.",
          note: "lee status y quotedAt",
        },
        { by: "Otro job en la cola", text: "Avisa al cliente.", note: "status = 'reminded'" },
      ],
      usualDies:
        "Si el proceso muere entre crear el presupuesto y anotarlo, la cola reintenta el job entero y crea un segundo presupuesto.",
      temporal: "Con Temporal",
      temporalDies:
        "Si el proceso muere, otro Worker sigue desde el último paso guardado. Un paso que ya está en el historial no se repite.",
      cost: "A cambio, Temporal necesita su propio servicio, que operás vos o pagás en Temporal Cloud, y Workers que alguien despliega y vigila. No siempre conviene: {lesson}.",
    },
    course: {
      title: "Un camino, de cero a producción",
      facts:
        "Gratis y sin cuenta, en español y en inglés. Al terminar, {diploma}. Los historiales que ves se grabaron en un servidor real de Temporal, y el código de {count} de las {total} lecciones se probó con el SDK de TypeScript {sdk} y Temporal Server {server}.",
      diploma: "un diploma con tu nombre",
      levels: "{count} niveles, en orden",
      stages: "{count} etapas en cada lección",
      // One line about each stage, in their order.
      about: {
        idea: "El problema, antes que la herramienta.",
        practice: "Predecís qué pasa y lo comprobás.",
        explanation: "Por qué pasó, y qué cuidar en producción.",
        recap: "Preguntas para comprobar y lo que te llevás.",
      },
    },
    begin: "Empezá por lo que ya conocés",
  },
  path: "Camino",
  // The other sections of the header, after the path.
  nav: { reference: "Referencia", search: "Buscar" },
  // A page's name inside a sentence, where it is a link.
  inSentence: { path: "camino", reference: "referencia" },
  pathTitle: "El camino, de cero a producción",
  pathCount: "{total} lecciones en {levels} niveles.",
  // After the last level.
  pathEnd: {
    title: "Al final, tu diploma",
    text: "Con las {total} lecciones completadas, Worker\u00a0B firma un diploma con tu nombre, para imprimir o guardar como PDF. No tiene validez legal.",
    link: "Ir al diploma",
  },
  level: "Nivel {number}",
  levelCount: "{total} lecciones",
  version: "Versión",
  source: "Código en GitHub",
  disclaimer:
    "Proyecto independiente. No está afiliado a Temporal Technologies ni cuenta con su respaldo.",

  stagesNav: "Etapas de la lección",
  stages: {
    idea: "Idea",
    practice: "Práctica",
    explanation: "Explicación",
    recap: "Repaso",
  },
  // From each stage to the next one, and back.
  goTo: ["Pasar a la práctica", "Leer la explicación", "Ir al repaso"],
  backTo: ["Volver a la idea", "Volver a la práctica", "Volver a la explicación"],
  question: { right: "Así es.", wrong: "No es así.", correct: "La correcta es: {option}" },
  // The cases of a group: how many (two are never "all"), what stands in their
  // place while none is open, and the mark of one that was.
  options: {
    two: "Hay 2 casos. Abrí los dos y compará.",
    count: "Hay {count} casos. Abrilos todos y compará.",
    closed: "Elegí un caso para ver qué pasó.",
    seen: "visto",
  },
  // Where the definition that a word opens leads.
  term: { lesson: "Se aprende en la lección {number}", glossary: "Verlo en el glosario" },

  // What each kind of span means, for the legend and for screen readers.
  timeline: {
    wait: "Espera: no se ejecuta nada",
    failed: "Falló o se cortó",
    done: "Terminó",
    lost: "Se ejecutó, pero el servicio no recibió su resultado",
    cut: "Se cortó a la mitad: el Worker murió antes de terminar",
    skipped: "No empezó",
    saved: "en el Temporal Service",
    // The decimal mark of a time: 12,3 or 12.3.
    decimal: ",",
  },

  lesson: {
    number: "Lección {number}",
    // A no-break space: the number never starts a line by itself.
    reference: "lección\u00a0{number}",
    outcome: "Al terminar vas a poder {outcome}",
    tested: "Probado con el SDK de TypeScript {sdk} y Temporal Server {server}.",
    reviewed: "Revisado el {date}.",
    sources: "Fuentes oficiales",
    // The end of every stage, and of the review line where there is one: a
    // link to a new issue on GitHub, and what it asks of the reader.
    report: "¿Viste un error?",
    reportAccount: "El enlace abre un issue en GitHub; necesitás una cuenta.",
    following: "Continuar",
    next: "Siguiente lección: {number}, {title}",
    last: "Esta es la última lección del camino.",
    backToPath: "Ver el camino completo",
    // The recap's block of links to the reference.
    inReference: "En la referencia",
    newTerms: "Términos nuevos en esta lección",
    sheet: "Para consultar mientras programás, en {sheet}",
    unstable: "Lo que usa y todavía no es estable",
  },

  referencePage: {
    title: "Referencia",
    description:
      "El glosario, los timeouts y reintentos, y las versiones de Temporal: para volver a un dato sin repetir la lección.",
    lead: "Para volver a un dato sin repetir la lección: el vocabulario, los valores por defecto y las versiones. Cada dato enlaza a la documentación oficial.",
    timeouts:
      "Qué timeout poner, qué pasa al vencer y cómo se reintenta una Activity, con el SDK de TypeScript.",
    glossary:
      "{count} términos de las lecciones, de {first} a {last}, con la lección que los enseña y, casi siempre, otras formas de decirlos en español.",
    versions:
      "El código de {count} de las {total} lecciones se probó con el CLI de Temporal {cli} (Server {server}) y el SDK de TypeScript {sdk}. Lo más reciente al {date}: Server {latestServer} y CLI {latestCli}, todavía sin probar acá.",
    noScript:
      "La búsqueda necesita JavaScript. Sin JavaScript, encontrás todo desde esta página y el {path}.",
    closing: "Para aprender un tema desde el principio, seguí el {path}.",
  },

  glossary: {
    title: "Glosario",
    description:
      "{count} términos de Temporal, cada uno con la lección que lo enseña y su página oficial.",
    lead: "{count} términos de las lecciones, de {first} a {last}. El nombre queda en inglés, como en el código y la documentación. Debajo, cuando las hay, otras formas de decirlo en español, para que puedas buscarlo; al final, la lección que lo enseña.",
    letters: "Letras",
    terms: "Términos",
    // The line under each name, then the line after its definition.
    spanish: "También se traduce como:",
    code: "En el código:",
    taught: "Se aprende en la lección",
    sheet: "En Timeouts y reintentos:",
    related: "Relacionados:",
    doc: "Documentación oficial",
    toLetters: "Letras",
  },

  sheet: {
    title: "Timeouts y reintentos",
    description:
      "Qué timeout poner, qué pasa al vencer, la Retry Policy por defecto y los Heartbeats, con el SDK de TypeScript.",
    lead: "Qué timeout poner, qué pasa al vencer y cómo se reintenta una Activity, con el SDK de TypeScript. Cada dato enlaza a su fuente.",
    tested: "Los ejemplos se probaron con el SDK de TypeScript {sdk} y Temporal Server {server}.",
    checked: "Los demás datos se comprobaron en la documentación y en los tipos del SDK {sdk}.",
  },
  onThisPage: "En esta página",
  // The last line of each section of the sheet and the versions page. The
  // footer's link to the code is `source`.
  sourceLine: {
    docs: "Fuente, en docs.temporal.io:",
    // When the line names more than one page.
    docsMany: "Fuentes, en docs.temporal.io:",
    lesson: "Lo explica la {lesson}.",
    // The link in it: a lesson's name starts the English sentence.
    link: "lección\u00a0{number}",
  },
  // A note in the margin, where a fact holds for one version.
  versionNote: {
    label: "Versión.",
    other: "¿Usás otra?",
    workerVersioning:
      "Con el CLI {cli}, {command} sigue funcionando, pero ya no se recomienda e imprime un warning. Su reemplazo está en {versions}.",
  },

  versions: {
    title: "Versiones",
    description:
      "Con qué versiones se probaron las lecciones, cuáles hay hoy y qué todavía no es estable.",
    lead: "¿Un ejemplo de Perdura vale para tu versión? Con qué se probaron las lecciones, qué salió después y cómo ver lo que usás vos.",
    reviewed:
      "Revisado el {date}. Esta página no tiene fecha fija de revisión: para lo más reciente, mirá las {notes}.",
    notes: "notas de versión",
    testedCode:
      "El código de {count} de las {total} lecciones se probó con el CLI de Temporal {cli} y el SDK de TypeScript {sdk}.",
    untested: "Las lecciones {list} no tienen código probado.",
    notYet:
      "Nada se probó todavía con Server {latestServer} ni con CLI {latestCli}, publicados el {date}.",
  },

  searchPage: {
    title: "Buscar",
    description: "Buscá en la referencia, el glosario y las lecciones.",
    label: "Buscar en la referencia y las lecciones",
    submit: "Buscar",
    hint: "Buscá en la referencia, el glosario y las lecciones. Probá con {examples}.",
    // Three, so that every language has three.
    examples: ["heartbeat", "reintentos", "Schedule-To-Close"] as [string, string, string],
    or: "o",
    loading: "Buscando «{q}»…",
    results: "Resultados para «{q}»: {parts}.",
    part: "{n} en {group}",
    more: "Solo los {n} primeros. Agregá una palabra para acotar.",
    dropped: "Palabras que no están en el sitio y se dejaron afuera: {words}.",
    // Each word left out, between the quotes of the language.
    word: "«{word}»",
    groups: { reference: "Referencia", glossary: "Glosario", lesson: "Lecciones" },
    none: "No hay resultados para «{q}».",
    noneHelp:
      "Probá con menos palabras o con el nombre en inglés: el sitio usa los términos de Temporal.",
    glossaryLink: "Ver el glosario",
    docs: "Buscar en la documentación de Temporal",
    unavailable: "La búsqueda no está disponible.",
    unavailableHelp: "No se pudo cargar el índice de búsqueda.",
    retry: "Reintentar",
    toReference: "Ir a la referencia",
    // Words that say nothing in a search, left out of it: Spanish, and English,
    // which readers mix with it. Each one is written as a key, without accents.
    stopWords:
      "a al algo ante antes cada como con cual cuales cuando cuanto cuantos de del desde diferencia diferencias donde durante e el en entre es esa ese eso esta este esto hace hacer haces hago hay la las le les lo los mas me mi muy no o para pero podes por porque puede puedo que queres quien quiero se si sin sirve sobre son sos soy su sus te tenes tengo tu tus un una uno unos unas usa usar usas uso vos y ya yo about am an and are as at be been between but by can could did difference differences do does for from had has have how i if in into is it its my not of on or our should so than that the their them then there these they this to us versus vs was we what when where which who why will with would you your",
    noScript:
      "La búsqueda necesita JavaScript. Sin JavaScript, encontrás todo desde la {reference} y el {path}.",
  },

  history: {
    // What each Event says, in plain words. {name} and the rest are its data,
    // set as code. A part in brackets is left out when that data is missing.
    events: {
      WorkflowExecutionStarted: "Empezó la ejecución[: {value}]",
      WorkflowExecutionCompleted: "La ejecución terminó[ y devolvió\u00a0{value}]",
      WorkflowExecutionFailed: "La ejecución falló[: {failure}][, se agotó\u00a0{timeout}]",
      WorkflowExecutionTimedOut: "La ejecución se quedó sin tiempo",
      WorkflowExecutionCancelRequested: "Llegó una solicitud para cancelar la ejecución",
      WorkflowExecutionCanceled: "La ejecución se canceló",
      WorkflowExecutionTerminated: "La ejecución se cerró a la fuerza, desde afuera",
      WorkflowExecutionContinuedAsNew: "La ejecución siguió en una nueva[, con {value}]",
      WorkflowExecutionSignaled: "Llegó la Signal {name}[: {value}]",
      WorkflowExecutionUpdateAdmitted: "Quedó anotado un Update[, {name}], antes de aceptarlo",
      WorkflowExecutionUpdateAccepted: "Se aceptó el Update {name}[: {value}]",
      WorkflowExecutionUpdateCompleted:
        "El Update {name} terminó[ y devolvió\u00a0{value}][, con el error {failure}]",
      WorkflowExecutionOptionsUpdated: "Cambiaron las opciones de la ejecución",
      WorkflowPropertiesModified: "El Workflow cambió su Memo",
      WorkflowPropertiesModifiedExternally: "Alguien cambió propiedades de la ejecución desde afuera",
      ActivityPropertiesModifiedExternally: "Alguien cambió opciones de una Activity desde afuera",
      WorkflowExecutionPaused: "Se pausó la ejecución",
      WorkflowExecutionUnpaused: "La ejecución siguió después de la pausa",
      WorkflowTaskScheduled: "El servicio pidió un Worker",
      WorkflowTaskStarted: "Un Worker tomó el Workflow",
      WorkflowTaskCompleted: "El Worker dijo qué sigue",
      WorkflowTaskFailed: "El código del Workflow falló[: {failure}]",
      WorkflowTaskTimedOut: "El Worker no respondió a tiempo[: {timeout}]",
      ActivityTaskScheduled: "Se pidió {name}",
      ActivityTaskStarted: "Un Worker la tomó, intento\u00a0{attempt}",
      ActivityTaskCompleted: "{name} terminó[ y devolvió\u00a0{value}]",
      ActivityTaskFailed: "{name} falló y no se reintenta[: {failure}]",
      ActivityTaskTimedOut: "{name} se quedó sin tiempo[: {timeout}][, después de {failure}]",
      ActivityTaskCancelRequested: "El Workflow pidió cancelar {name}",
      ActivityTaskCanceled: "{name} se canceló",
      TimerStarted: "Empezó una espera de\u00a0{wait}",
      TimerFired: "Se cumplió la espera de\u00a0{wait}",
      TimerCanceled: "Se canceló la espera de\u00a0{wait}",
      StartChildWorkflowExecutionInitiated: "Se pidió el Child Workflow {name}",
      StartChildWorkflowExecutionFailed: "No se pudo iniciar el Child Workflow {name}",
      ChildWorkflowExecutionStarted: "Empezó el Child Workflow {name}",
      ChildWorkflowExecutionCompleted: "El Child Workflow {name} terminó[ y devolvió\u00a0{value}]",
      ChildWorkflowExecutionFailed: "El Child Workflow {name} falló[: {failure}]",
      ChildWorkflowExecutionCanceled: "El Child Workflow {name} se canceló",
      ChildWorkflowExecutionTimedOut: "El Child Workflow {name} se quedó sin tiempo",
      ChildWorkflowExecutionTerminated: "El Child Workflow {name} se cerró a la fuerza",
      SignalExternalWorkflowExecutionInitiated:
        "El Workflow pidió enviar la Signal {name}[: {value}]",
      SignalExternalWorkflowExecutionFailed: "No se pudo enviar la Signal {name}",
      ExternalWorkflowExecutionSignaled: "La Signal {name} llegó a su Workflow",
      RequestCancelExternalWorkflowExecutionInitiated: "El Workflow pidió cancelar {name}",
      RequestCancelExternalWorkflowExecutionFailed: "No se pudo pedir que se cancele {name}",
      ExternalWorkflowExecutionCancelRequested: "{name} recibió la solicitud de cancelar",
      MarkerRecorded: "Se guardó la marca {name}[: {value}]",
      UpsertWorkflowSearchAttributes: "Se guardó el Search Attribute {name}[: {value}]",
      NexusOperationScheduled: "Se pidió la operación Nexus {name}",
      NexusOperationStarted: "Empezó la operación Nexus {name}",
      NexusOperationCompleted: "La operación Nexus {name} terminó[ y devolvió\u00a0{value}]",
      NexusOperationFailed: "La operación Nexus {name} falló[: {failure}]",
      NexusOperationCanceled: "La operación Nexus {name} se canceló",
      NexusOperationTimedOut: "La operación Nexus {name} se quedó sin tiempo[: {timeout}]",
      NexusOperationCancelRequested: "El Workflow pidió cancelar la operación Nexus {name}",
      NexusOperationCancelRequestCompleted:
        "La operación Nexus {name} recibió la solicitud de cancelar",
      NexusOperationCancelRequestFailed:
        "No se pudo pedir que se cancele la operación Nexus {name}",
    },
    columns: { id: "ID", event: "Event", says: "Qué dice", data: "Datos" },
    attempt: "intento\u00a0{attempt}",
    // The last row, when the execution is still open. Its open steps follow.
    open: "Sin cerrar: la ejecución",
    timer: "la espera de\u00a0{wait}",
    // A row between two Events: the service does not save it.
    deployed: "Acá se desplegó el código nuevo",
    // Under a history without the Worker's turns.
    left: "Events WorkflowTask omitidos:\u00a0{count}",
  },
  code: {
    // The button that copies a block, before and after.
    copy: "Copiar",
    copied: "Copiado",
    // What a listing says of a line it points out.
    added: "agregada",
    moved: "movida",
    changed: "cambiada",
    removed: "borrada",
    // Beside the name of a file that is not shown from its start.
    from: "desde la línea\u00a0{line}",
  },
  simulator: {
    label: "Simulador",
    choose: "¿Cuándo muere el Worker?",
    // Over the choices: before the first step, and once one is under way.
    compare: "Es el mismo código en las tres caídas. Al final se comparan.",
    chooseHint: "Si elegís otra caída, empieza otra reparación.",
    moments: {
      wait: "Durante la espera",
      quote: "Durante createQuote",
      reminder: "Durante remindCustomer",
    },
    untried: "Sin probar",
    results: {
      wait: "Nada se repitió",
      quote: "createQuote: 2\u00a0intentos",
      reminder: "remindCustomer: 2\u00a0intentos",
    },
    // On the line of the code where what was chosen will happen.
    preview: { wait: "Acá muere", quote: "Acá muere", reminder: "Acá muere" },
    // Over the story: which of the choices is being tried.
    run: "Caída {number} de {total}:",
    another: "Elegir otra",
    // The steps, one by one. The last word names the one where what was chosen happens.
    steps: "Pasos",
    at: "Paso",
    turn: "caída",
    previous: "Anterior",
    // At the end, all of them together.
    resultsTitle: "Resultados",
    counted: "Resultados: {tried} de {total}.",
    try: "Probar",
    step: "Paso {step} de {total}",
    status: {
      ready: "Worker {worker}, esperando",
      running: "Worker {worker}, ejecutando",
      // On the line of the wait: nobody runs it.
      waiting: "Worker {worker}, esperando",
      replay: "Worker {worker}, en replay",
      retry: "Worker {worker}, reintentando",
      saved: "Worker {worker}, esperando",
      down: "Sin Worker",
      idle: "Sin Worker",
      done: "Terminado",
    },
    // What each press causes. No two in a row say the same, and a hint says what
    // the label cannot, if anything.
    actions: {
      begin: { label: "Iniciar la reparación", hint: "El servicio le da el trabajo al Worker A." },
      kill: {
        label: "Matar el Worker A",
        hint: "El Worker A deja de ejecutar el código y pierde su memoria.",
      },
      finish: { label: "Dejar que {activity} termine" },
      timer: { label: "Dejar pasar los 3\u00a0días" },
      timeout: {
        label: "Dejar pasar los 10\u00a0segundos",
        hint: "{activity} tiene 10 segundos para responder. Ese plazo es su timeout.",
      },
      start: {
        label: "Iniciar el Worker B",
        hint: "El Worker B le pide al servicio el trabajo pendiente.",
      },
      // Where the code gets to.
      follow: {
        resume: "Dejar que el Worker B retome el Workflow",
        wait: "Dejar que el código llegue a la espera",
        reminder: "Dejar que el código llegue a remindCustomer",
        end: "Dejar que el código termine",
      },
      again: {
        wait: "Probar la caída durante la espera",
        quote: "Probar la caída durante createQuote",
        reminder: "Probar la caída durante remindCustomer",
      },
      // Once all of them were tried, what the comparison says.
      explain: {
        label: "Leer la explicación",
        hint: "Se repite lo que no llegó a guardarse; lo guardado se lee.",
      },
    },
    back: "Ver el paso anterior",
    lost: "se perdió",
    from: "del Event {id}",
    marks: { now: "en curso", ran: "ejecutado", read: "leído del historial", died: "murió" },
    // The same mark, on its line: short.
    read: "leído",
    // The two columns of marks.
    workers: "A y B: Workers",
    // Asked before it happens, and what each answer is told when it does.
    predictions: {
      wait: {
        ask: "Cuando arranque el Worker B, ¿qué se va a ejecutar otra vez?",
        answers: [
          {
            say: "Nada",
            verdict:
              "Predijiste “nada”, y así fue: createQuote ya tenía su resultado y la espera la cuenta el servicio.",
          },
          {
            say: "createQuote",
            verdict:
              "Predijiste createQuote. Su resultado ya estaba en el Event 7: se lee, no se ejecuta.",
          },
          {
            say: "createQuote y la espera",
            verdict:
              "Predijiste createQuote y la espera. El código empieza de nuevo, pero lo guardado se lee: nada se repite.",
          },
        ],
      },
      quote: {
        ask: "Cuando arranque el Worker B, ¿qué se va a ejecutar otra vez?",
        answers: [
          {
            say: "Nada: ya estaba pedido",
            verdict:
              "Predijiste “nada”. El Event 5 guarda el pedido, no el resultado. Sin resultado, se ejecuta otra vez.",
          },
          {
            say: "createQuote",
            verdict: "Predijiste createQuote, y así fue: del intento 1 no quedó ningún resultado.",
          },
          {
            say: "Nada: termina con error",
            verdict:
              "Predijiste un error. Murió el Worker, no la reparación: el servicio programó otro intento.",
          },
        ],
      },
      reminder: {
        ask: "Cuando arranque el Worker B, ¿qué se va a ejecutar otra vez?",
        answers: [
          {
            say: "createQuote y remindCustomer",
            verdict:
              "Predijiste las dos. remindCustomer, sí. createQuote, no: su resultado ya estaba en el Event 7.",
          },
          {
            say: "Nada: ya estaba pedido",
            verdict:
              "Predijiste “nada”. El Event 16 guarda el pedido, no el resultado. Sin resultado, se ejecuta otra vez.",
          },
          {
            say: "remindCustomer",
            verdict: "Predijiste remindCustomer, y así fue: era lo único sin resultado guardado.",
          },
        ],
      },
    },
    predicted: "Predijiste: “{answer}”.",
    memory: "Memoria:",
    // What each step of each recording did, and where: the place comes before
    // the first colon.
    stories: {
      wait: [
        {
          did: "Todavía no se ejecutó nada.",
          changed: [
            "Código: en la línea 2, la espera, vas a matar el Worker A.",
            "Worker: A, esperando.",
            "Historial: vacío.",
          ],
        },
        {
          did: "Iniciaste la reparación.",
          changed: [
            "Código: el Worker A ejecuta la línea 1, createQuote.",
            "Historial: nuevos Events 1 y 5, “Se pidió el presupuesto”.",
          ],
          why: "Se guardó el pedido; el resultado, todavía no.",
        },
        {
          did: "createQuote terminó.",
          changed: [
            "Historial: nuevo Event 7, 'quote-17'.",
            "Memoria: quote = 'quote-17'.",
            "Código: pasó a la línea 2, la espera. Nuevo Event 11.",
          ],
          why: "Primero se guarda el resultado; después sigue el código.",
        },
        {
          did: "Mataste el Worker A.",
          changed: [
            "Worker: A murió en la línea 2, la espera.",
            "Memoria: se perdió quote = 'quote-17'.",
            "Historial: igual.",
          ],
          why: "El historial vive en el servicio, no en el Worker.",
        },
        {
          did: "Pasaron 3 días.",
          changed: [
            "Reloj: terminó la espera de 3 días.",
            "Código: nadie lo ejecuta.",
            "Historial: nuevo Event 12, “Pasaron los 3 días”.",
          ],
          why: "La espera la cuenta el servicio, no un Worker.",
        },
        {
          did: "Arrancó el Worker B.",
          changed: [
            "Código: B empieza por la línea 1, createQuote.",
            "Historial: se lee el Event 7.",
            "Memoria: quote = 'quote-17', otra vez.",
          ],
          why: "createQuote no se ejecuta: su resultado ya estaba guardado.",
        },
        {
          did: "El código llegó a la espera.",
          changed: [
            "Código: la línea 2, la espera, se lee del historial.",
            "Historial: se lee el Event 12.",
          ],
          why: "No empieza otra espera. Esto es un replay: el código corre de nuevo y lee lo guardado.",
        },
        {
          did: "El código llegó a remindCustomer.",
          changed: [
            "Código: el Worker B ejecuta la línea 3, remindCustomer.",
            "Historial: nuevo Event 16, “Se pidió avisar al cliente”.",
          ],
          why: "No estaba en el historial: es trabajo nuevo.",
        },
        {
          did: "remindCustomer terminó.",
          changed: [
            "Historial: nuevos Events 18 y 22, “Terminó la reparación”.",
            "Código: terminó la línea 3, remindCustomer, la última.",
          ],
          why: "Cada paso se hizo una sola vez.",
        },
      ],
      quote: [
        {
          did: "Todavía no se ejecutó nada.",
          changed: [
            "Código: en la línea 1, createQuote, vas a matar el Worker A.",
            "Worker: A, esperando.",
            "Historial: vacío.",
          ],
        },
        {
          did: "Iniciaste la reparación.",
          changed: [
            "Código: el Worker A ejecuta la línea 1, createQuote.",
            "Historial: nuevos Events 1 y 5, “Se pidió el presupuesto”.",
          ],
          why: "Se guardó el pedido; el resultado, todavía no.",
        },
        {
          did: "Mataste el Worker A.",
          changed: [
            "Worker: A murió en la línea 1, a mitad de createQuote.",
            "Historial: igual. El intento 1 quedó sin respuesta.",
          ],
          why: "El servicio no sabe si el presupuesto se llegó a crear.",
        },
        {
          did: "Pasaron 10 segundos sin respuesta.",
          changed: [
            "Reloj: venció el timeout de 10 segundos.",
            "Servicio: programó el intento 2.",
            "Historial: igual.",
          ],
          why: "Un intento que se va a repetir no deja ningún Event: el historial lo anota recién cuando la Activity termina o agota sus reintentos.",
        },
        {
          did: "Arrancó el Worker B.",
          changed: [
            "Worker: B ejecuta createQuote, intento 2, con los datos del Event 5.",
            "Código: la línea 1 espera ese resultado; el Workflow todavía no corre.",
            "Historial: igual.",
          ],
          why: "Del intento 1 no quedó ningún resultado: no hay nada para leer.",
        },
        {
          did: "createQuote terminó.",
          changed: [
            "Historial: nuevo Event 7, 'quote-17'.",
            "Memoria: nada todavía; falta que el Workflow lo lea.",
          ],
          why: "Ahora puede haber dos presupuestos, uno por intento: por eso existe la idempotencia (lección 2.4).",
        },
        {
          did: "El Worker B retomó el Workflow.",
          changed: [
            "Código: empieza por la línea 1, createQuote.",
            "Historial: se lee el Event 7.",
            "Memoria: quote = 'quote-17'.",
          ],
          why: "Esto es un replay: el código corre de nuevo y lee lo guardado.",
        },
        {
          did: "El código llegó a la espera.",
          changed: [
            "Código: pasó a la línea 2, la espera.",
            "Historial: nuevo Event 11, “Empezó la espera de 3 días”.",
          ],
          why: "No estaba en el historial: es una espera nueva.",
        },
        {
          did: "Pasaron 3 días.",
          changed: [
            "Reloj: terminó la espera de 3 días.",
            "Historial: nuevos Events 12 y 16, “Se pidió avisar al cliente”.",
            "Código: el Worker B ejecuta la línea 3, remindCustomer.",
          ],
        },
        {
          did: "remindCustomer terminó.",
          changed: [
            "Historial: nuevos Events 18 y 22, “Terminó la reparación”.",
            "Código: terminó la línea 3, remindCustomer, la última.",
          ],
          why: "createQuote empezó 2 veces; la espera y el aviso, una.",
        },
      ],
      reminder: [
        {
          did: "Todavía no se ejecutó nada.",
          changed: [
            "Código: en la línea 3, remindCustomer, vas a matar el Worker A.",
            "Worker: A, esperando.",
            "Historial: vacío.",
          ],
        },
        {
          did: "Iniciaste la reparación.",
          changed: [
            "Código: el Worker A ejecuta la línea 1, createQuote.",
            "Historial: nuevos Events 1 y 5, “Se pidió el presupuesto”.",
          ],
          why: "Se guardó el pedido; el resultado, todavía no.",
        },
        {
          did: "createQuote terminó.",
          changed: [
            "Historial: nuevo Event 7, 'quote-17'.",
            "Memoria: quote = 'quote-17'.",
            "Código: pasó a la línea 2, la espera. Nuevo Event 11.",
          ],
          why: "Primero se guarda el resultado; después sigue el código.",
        },
        {
          did: "Pasaron 3 días.",
          changed: [
            "Reloj: terminó la espera de 3 días.",
            "Historial: nuevos Events 12 y 16, “Se pidió avisar al cliente”.",
            "Código: el Worker A ejecuta la línea 3, remindCustomer.",
          ],
        },
        {
          did: "Mataste el Worker A.",
          changed: [
            "Worker: A murió en la línea 3, a mitad de remindCustomer.",
            "Memoria: se perdió quote = 'quote-17'.",
            "Historial: igual. El intento 1 quedó sin respuesta.",
          ],
          why: "El servicio no sabe si el aviso llegó a salir.",
        },
        {
          did: "Pasaron 10 segundos sin respuesta.",
          changed: [
            "Reloj: venció el timeout de 10 segundos.",
            "Servicio: programó el intento 2.",
            "Historial: igual.",
          ],
          why: "Un intento que se va a repetir no deja ningún Event: el historial lo anota recién cuando la Activity termina o agota sus reintentos.",
        },
        {
          did: "Arrancó el Worker B.",
          changed: [
            "Worker: B ejecuta remindCustomer, intento 2, con los datos del Event 16.",
            "Código: la línea 3 espera ese resultado; el Workflow todavía no corre.",
            "Historial: igual.",
          ],
          why: "Del intento 1 no quedó ningún resultado: no hay nada para leer.",
        },
        {
          did: "remindCustomer terminó.",
          changed: [
            "Historial: nuevo Event 18, “El cliente recibió el aviso”.",
            "Memoria: nada todavía.",
          ],
          why: "Ya está guardado: no se ejecuta otra vez.",
        },
        {
          did: "El Worker B retomó el Workflow.",
          changed: [
            "Código: empieza por la línea 1, createQuote.",
            "Historial: se lee el Event 7.",
            "Memoria: quote = 'quote-17', otra vez.",
          ],
          why: "Esto es un replay: el código corre de nuevo y lee lo guardado. createQuote no se repite.",
        },
        {
          did: "El código llegó a la espera.",
          changed: [
            "Código: la línea 2, la espera, se lee del historial.",
            "Historial: se lee el Event 12.",
          ],
          why: "La espera tampoco se repite.",
        },
        {
          did: "El código llegó a remindCustomer.",
          changed: [
            "Código: la línea 3, remindCustomer, se lee del historial.",
            "Historial: se lee el Event 18.",
          ],
          why: "El intento 2 ya la había completado.",
        },
        {
          did: "El código terminó.",
          changed: ["Historial: nuevo Event 22, “Terminó la reparación”."],
          why: "remindCustomer empezó 2 veces; createQuote y la espera, una.",
        },
      ],
    },
    result: "Resultado:",
    retried: "Intento {attempt}.",
    failed: "El anterior falló:",
    // Folded: the message to look for in a log.
    error: "Ver el error grabado",
    historyTitle: "Historial guardado por el servicio",
    historyShort: "Historial guardado",
    // Beside its title, what the step did to it: one Event, two, or all of a row.
    // The short title goes with it where the buttons of a phone cover the other one.
    news: {
      title: "Historial",
      saved: [
        "Nuevo: Event {last}",
        "Nuevos: Events {first} y {last}",
        "Nuevos: Events {first} a {last}",
      ],
      reading: "Se lee el Event {id}",
      same: "Coincide el Event {id}",
      different: "No coincide el Event {id}",
      none: "Sin Events nuevos",
    },
    // In what the step brought.
    fresh: "Nuevo",
    columns: { id: "ID", event: "Qué pasó", state: "Estado" },
    states: {
      Started: "Iniciado",
      Scheduled: "Programado",
      Completed: "Completado",
      Fired: "Cumplido",
      Failed: "Falló",
      Signaled: "Recibido",
      Canceled: "Cancelado",
    },
    events: {
      WorkflowExecutionStarted: "Empezó la reparación",
      WorkflowTaskScheduled: "El servicio pidió un Worker",
      WorkflowTaskStarted: "Un Worker tomó el código",
      WorkflowTaskCompleted: "El Worker dijo qué sigue",
      "ActivityTaskScheduled createQuote": "Se pidió el presupuesto",
      "ActivityTaskStarted createQuote": "Un Worker tomó el presupuesto",
      "ActivityTaskCompleted createQuote": "El presupuesto quedó listo",
      TimerStarted: "Empezó la espera de 3\u00a0días",
      TimerFired: "Pasaron los 3\u00a0días",
      "ActivityTaskScheduled remindCustomer": "Se pidió avisar al cliente",
      "ActivityTaskStarted remindCustomer": "Un Worker tomó el aviso",
      "ActivityTaskCompleted remindCustomer": "El cliente recibió el aviso",
      WorkflowExecutionCompleted: "Terminó la reparación",
      WorkflowTaskFailed: "El código no coincidió",
      "ActivityTaskScheduled notifyShop": "Se pidió avisar al taller",
      "ActivityTaskStarted notifyShop": "Un Worker tomó el aviso al taller",
      "ActivityTaskCompleted notifyShop": "El taller recibió el aviso",
    },
    reading: "Se lee ahora",
    compared: { same: "Coincide", different: "No coincide" },
    nothing: "nada todavía",
    // The service knows about it, and writes its Event when it ends.
    attempt: "Sin Event todavía: {activity}, intento {attempt}",
    pending: { running: "En curso", lost: "Sin respuesta", waiting: "Espera un Worker", failing: "Va a fallar igual" },
    emptyHistory: "Vacío. Acá va a aparecer cada paso que el servicio guarde.",
    shown: "Se muestran {shown} de {total} Events.",
    // The rows the step says nothing about, where they do not all fit.
    already: ["Ya estaba: {last}", "Ya estaban: {first} y {last}"],
    showAll: "Mostrar todos",
    showMain: "Mostrar los principales",
    note: "Simulación guiada, con el tiempo comprimido. El historial se grabó en un servidor real.",
    transcript: "Leer las tres ejecuciones como texto, con su resultado",
    noScript:
      "Sin JavaScript no se puede avanzar. Abajo están las tres ejecuciones, contadas paso a paso.",
  },
  // What the second simulator says in its own words: the rest is the same.
  change: {
    choose: "¿Qué cambio desplegás?",
    compare: "Los tres parten del mismo historial. Al final se comparan.",
    chooseHint: "Si elegís otro cambio, empieza otra reparación.",
    moments: {
      reorder: "Avisar antes de esperar",
      "longer-wait": "Esperar 5 días, no 3",
      "new-step": "Agregar un paso al final",
    },
    results: {
      reorder: "Quedó trabada",
      "longer-wait": "Siguió, y esperó 3 días",
      "new-step": "Siguió, con el paso nuevo",
    },
    preview: {
      reorder: "Cambia de orden",
      "longer-wait": "Pasa a 5\u00a0días",
      "new-step": "Se agrega un paso",
    },
    run: "Cambio {number} de {total}:",
    another: "Elegir otro",
    turn: "cambio",
    status: {
      waiting: "Worker {worker}, esperando",
      deployed: "Worker {worker}, código nuevo",
      replay: "Worker {worker}, en replay",
      mismatch: "Worker {worker}, en replay",
      failed: "Worker {worker}, con un error",
      running: "Worker {worker}, ejecutando",
      done: "Terminado",
    },
    actions: {
      ready: {
        label: "Desplegar el cambio",
        hint: "El Worker A se detiene y arranca el Worker B, con el código nuevo.",
      },
      deployed: {
        label: "Dejar pasar los 3\u00a0días",
        hint: "El servicio le da la reparación al Worker B.",
      },
      follow: {
        wait: "Dejar que el código llegue a la espera",
        reminder: "Dejar que el código llegue a remindCustomer",
      },
      mismatch: { label: "Dejar que el Worker B informe que no coincide" },
      failed: {
        label: "Volver al código anterior",
        hint: "Arranca el Worker C, con el código que esta reparación conoce.",
      },
      finish: { label: "Dejar que {activity} termine" },
      again: {
        reorder: "Probar el cambio de orden",
        "longer-wait": "Probar una espera más larga",
        "new-step": "Probar un paso nuevo al final",
      },
      explain: {
        label: "Leer la explicación",
        hint: "Hasta donde llega el historial, el código tiene que pedir los mismos pasos, en el mismo orden; lo que viene después se puede cambiar.",
      },
    },
    marks: { now: "en curso", ran: "ejecutado", read: "coincide", died: "no coincide" },
    read: "coincide",
    changed: "línea cambiada",
    // Beside the longer wait, what it said.
    was: "antes: '3 days'",
    predictions: {
      reorder: {
        ask: "Cuando el Worker B retome esta reparación, ¿qué va a pasar?",
        answers: [
          {
            say: "Sigue con el resto",
            verdict:
              "Predijiste que sigue. No puede: el código pide remindCustomer y, en ese lugar, el historial tiene una espera.",
          },
          {
            say: "Queda trabada",
            verdict:
              "Predijiste que queda trabada, y así fue: sigue abierta, y cada intento va a fallar igual.",
          },
          {
            say: "Falla y se cierra",
            verdict:
              "Predijiste que falla y se cierra. Queda abierta: si el código no coincide, el servicio reintenta.",
          },
        ],
      },
      "longer-wait": {
        ask: "Cuando el Worker B retome esta reparación, ¿qué va a pasar?",
        answers: [
          {
            say: "Sigue con el resto",
            verdict:
              "Predijiste que sigue, y así fue: el historial también tiene una espera. Cuánto dura no se compara.",
          },
          {
            say: "Queda trabada",
            verdict:
              "Predijiste que queda trabada. No: el historial también tiene una espera, y cuánto dura no se compara.",
          },
          {
            say: "Falla y se cierra",
            verdict:
              "Predijiste que falla y se cierra. No hay error: el historial también tiene una espera, y cuánto dura no se compara.",
          },
        ],
      },
      "new-step": {
        ask: "Cuando el Worker B retome esta reparación, ¿qué va a pasar?",
        answers: [
          {
            say: "Sigue con el resto",
            verdict:
              "Predijiste que sigue, y así fue: lo guardado coincide y el paso nuevo viene después.",
          },
          {
            say: "Queda trabada",
            verdict:
              "Predijiste que queda trabada. No: lo guardado coincide y el paso nuevo viene después.",
          },
          {
            say: "Falla y se cierra",
            verdict:
              "Predijiste que falla y se cierra. No hay error: lo guardado coincide y el paso nuevo viene después.",
          },
        ],
      },
    },
    stories: {
      reorder: [
        {
          did: "Hay una reparación abierta, en plena espera.",
          changed: [
            "Código: A está en la línea 2, la espera.",
            "Memoria: quote = 'quote-17'.",
            "Historial: ya tiene los Events 1, 5, 7 y 11.",
          ],
          why: "Vas a cambiar de lugar las líneas 2 y 3: la espera y remindCustomer.",
        },
        {
          did: "Desplegaste el cambio.",
          changed: [
            "Código: remindCustomer pasó a la línea 2, y la espera, a la 3.",
            "Worker: se detuvo A y arrancó B, sin memoria.",
            "Historial: igual.",
          ],
          why: "B todavía no retomó esta reparación: por eso no hay ningún error.",
        },
        {
          did: "Pasaron 3 días y B retomó la reparación.",
          changed: [
            "Reloj: terminó la espera. Nuevo Event 12.",
            "Código: la línea 1, createQuote, coincide con el Event 5.",
            "Memoria: quote = 'quote-17'. Se lee el Event 7.",
          ],
          why: "El código pide lo mismo que ya está guardado.",
        },
        {
          did: "El código llegó a remindCustomer.",
          changed: [
            "Código: la línea 2 pide remindCustomer.",
            "Historial: ahí tiene una espera. No coincide el Event 11.",
          ],
          why: "Un paso que no coincide no se puede saltear.",
        },
        {
          did: "El Worker B informó que no coincide.",
          changed: [
            "Historial: nuevo Event 15, “El código no coincidió”.",
            "Memoria: se perdió quote = 'quote-17'.",
            "Servicio: programó otro intento, que también va a fallar.",
          ],
          why: "La reparación no falla: queda abierta y trabada.",
        },
        {
          did: "Volviste al código anterior.",
          changed: [
            "Worker: arrancó C, con el código de antes.",
            "Código: la línea 1, createQuote, coincide con el Event 5.",
            "Memoria: quote = 'quote-17'. Se lee el Event 7.",
          ],
          why: "El error no rompió lo que ya estaba guardado.",
        },
        {
          did: "El código llegó a la espera.",
          changed: [
            "Código: la línea 2, la espera, coincide con el Event 11.",
            "Historial: se lee el Event 12.",
          ],
          why: "La espera ya terminó: no empieza otra.",
        },
        {
          did: "El código llegó a remindCustomer.",
          changed: [
            "Código: el Worker C ejecuta la línea 3, remindCustomer.",
            "Historial: nuevo Event 19, “Se pidió avisar al cliente”.",
          ],
          why: "No estaba en el historial: es trabajo nuevo.",
        },
        {
          did: "remindCustomer terminó.",
          changed: [
            "Historial: nuevos Events 21 y 25, “Terminó la reparación”.",
            "Código: terminó la línea 3, remindCustomer, la última.",
          ],
          why: "Hubo un solo aviso: B nunca llegó a ejecutar remindCustomer.",
        },
      ],
      "longer-wait": [
        {
          did: "Hay una reparación abierta, en plena espera.",
          changed: [
            "Código: A está en la línea 2, la espera.",
            "Memoria: quote = 'quote-17'.",
            "Historial: ya tiene los Events 1, 5, 7 y 11.",
          ],
          why: "Vas a cambiar la línea 2, la espera: '3 days' pasa a ser '5 days'.",
        },
        {
          did: "Desplegaste el cambio.",
          changed: [
            "Código: la línea 2, la espera, ahora dice '5 days'; antes, '3 days'.",
            "Worker: se detuvo A y arrancó B, sin memoria.",
            "Historial: igual.",
          ],
          why: "B todavía no retomó esta reparación.",
        },
        {
          did: "Pasaron 3 días y B retomó la reparación.",
          changed: [
            "Reloj: terminó la espera. Nuevo Event 12.",
            "Código: la línea 1, createQuote, coincide con el Event 5.",
            "Memoria: quote = 'quote-17'. Se lee el Event 7.",
          ],
          why: "El código pide lo mismo que ya está guardado.",
        },
        {
          did: "El código llegó a la espera.",
          changed: [
            "Código: la línea 2 pide una espera y coincide con el Event 11.",
            "Historial: se lee el Event 12.",
          ],
          why: "Se compara qué paso es, no cuánto dura.",
        },
        {
          did: "El código llegó a remindCustomer.",
          changed: [
            "Código: el Worker B ejecuta la línea 3, remindCustomer.",
            "Historial: nuevo Event 16, “Se pidió avisar al cliente”.",
          ],
          why: "No estaba en el historial: es trabajo nuevo.",
        },
        {
          did: "remindCustomer terminó.",
          changed: [
            "Historial: nuevos Events 18 y 22, “Terminó la reparación”.",
            "Código: terminó la línea 3, remindCustomer, la última.",
          ],
          why: "Esperó 3 días: esa espera ya estaba pedida.",
        },
      ],
      "new-step": [
        {
          did: "Hay una reparación abierta, en plena espera.",
          changed: [
            "Código: A está en la línea 2, la espera.",
            "Memoria: quote = 'quote-17'.",
            "Historial: ya tiene los Events 1, 5, 7 y 11.",
          ],
          why: "Vas a agregar notifyShop después de la línea 3, remindCustomer.",
        },
        {
          did: "Desplegaste el cambio.",
          changed: [
            "Código: la línea 4, notifyShop, es nueva.",
            "Worker: se detuvo A y arrancó B, sin memoria.",
            "Historial: igual.",
          ],
          why: "B todavía no retomó esta reparación.",
        },
        {
          did: "Pasaron 3 días y B retomó la reparación.",
          changed: [
            "Reloj: terminó la espera. Nuevo Event 12.",
            "Código: la línea 1, createQuote, coincide con el Event 5.",
            "Memoria: quote = 'quote-17'. Se lee el Event 7.",
          ],
          why: "El código pide lo mismo que ya está guardado.",
        },
        {
          did: "El código llegó a la espera.",
          changed: [
            "Código: la línea 2, la espera, coincide con el Event 11.",
            "Historial: se lee el Event 12.",
          ],
          why: "La espera ya terminó: no empieza otra.",
        },
        {
          did: "El código llegó a remindCustomer.",
          changed: [
            "Código: el Worker B ejecuta la línea 3, remindCustomer.",
            "Historial: nuevo Event 16, “Se pidió avisar al cliente”.",
          ],
          why: "No estaba en el historial: es trabajo nuevo.",
        },
        {
          did: "remindCustomer terminó.",
          changed: [
            "Historial: nuevos Events 18 y 22, “Se pidió avisar al taller”.",
            "Código: el Worker B ejecuta la línea 4, notifyShop.",
          ],
          why: "El historial no había llegado hasta ahí: no hay con qué comparar.",
        },
        {
          did: "notifyShop terminó.",
          changed: [
            "Historial: nuevos Events 24 y 28, “Terminó la reparación”.",
            "Código: terminó la línea 4, notifyShop, la última.",
          ],
          why: "Lo nuevo corrió porque estaba después de lo guardado.",
        },
      ],
    },
  },
  // What the third simulator says in its own words: the rest is the same.
  lostAnswer: {
    choose: "¿Qué se pierde en la red?",
    compare: "Es el mismo cobro en las tres fallas. Al final se comparan.",
    chooseHint: "Si elegís otra falla, empieza otro cobro.",
    moments: {
      "lost-answer": "La respuesta",
      "lost-request": "La solicitud",
      "with-key": "La respuesta, con clave de idempotencia",
    },
    results: {
      "lost-answer": "2\u00a0cobros",
      "lost-request": "1\u00a0cobro",
      "with-key": "1\u00a0cobro",
    },
    preview: {
      "lost-answer": "Sin respuesta",
      "lost-request": "No llega",
      "with-key": "Sin respuesta",
    },
    run: "Falla {number} de {total}:",
    turn: "falla",
    status: {
      ready: "Worker {worker}, esperando",
      running: "Worker {worker}, intento 1",
      cut: "Worker {worker}, con un error",
      retry: "Worker {worker}, intento 2",
      answered: "Worker {worker}, esperando",
      done: "Terminado",
    },
    actions: {
      ready: { label: "Iniciar el cobro", hint: "El servicio le da chargeCard al Worker A." },
      running: {
        label: "Cortar la conexión",
        after: "Se corta después de que el sistema de pagos cobra.",
        before: "Se corta antes de que la solicitud llegue al sistema de pagos.",
      },
      cut: {
        label: "Dejar pasar los 5\u00a0segundos",
        hint: "Esta Retry Policy espera 5 segundos antes del intento 2. El servicio cuenta ese tiempo.",
      },
      retry: { label: "Dejar que chargeCard termine", hint: "Esta vez la conexión no se corta." },
      answered: { label: "Dejar que el Workflow termine" },
      again: {
        "lost-answer": "Probar perdiendo la respuesta",
        "lost-request": "Probar perdiendo la solicitud",
        "with-key": "Probar con una clave de idempotencia",
      },
      explain: {
        label: "Leer la explicación",
        hint: "El Worker ve siempre el mismo error, así que la Activity se repite; la clave de idempotencia es lo que evita repetir el cobro.",
      },
    },
    marks: { now: "en curso", ran: "ejecutado", read: "leído del historial", died: "falló" },
    column: "Intento {attempt}",
    attempts: "1 y 2: intentos",
    changed: "línea cambiada",
    predictions: {
      "lost-answer": {
        ask: "Temporal va a reintentar chargeCard. Al terminar, ¿cuántos cobros va a tener el cliente?",
        answers: [
          {
            say: "Ninguno",
            verdict:
              "Predijiste ninguno. Se perdió la respuesta, no el cobro: charge-1 ya estaba hecho y el reintento sumó otro.",
          },
          {
            say: "1 cobro",
            verdict:
              "Predijiste 1. El sistema de pagos no tiene cómo saber que las dos solicitudes son el mismo cobro.",
          },
          {
            say: "2 cobros",
            verdict: "Predijiste 2, y así fue: charge-1 ya estaba hecho y el reintento pidió otro.",
          },
        ],
      },
      "lost-request": {
        ask: "Temporal va a reintentar chargeCard. Al terminar, ¿cuántos cobros va a tener el cliente?",
        answers: [
          {
            say: "Ninguno",
            verdict: "Predijiste ninguno. El reintento sí llegó: este es el primer cobro.",
          },
          {
            say: "1 cobro",
            verdict:
              "Predijiste 1, y así fue: el intento 1 nunca llegó, así que este es el primero.",
          },
          {
            say: "2 cobros",
            verdict:
              "Predijiste 2. El intento 1 nunca llegó al sistema de pagos: no había ningún cobro antes.",
          },
        ],
      },
      "with-key": {
        ask: "Temporal va a reintentar chargeCard. Al terminar, ¿cuántos cobros va a tener el cliente?",
        answers: [
          {
            say: "Ninguno",
            verdict:
              "Predijiste ninguno. Se perdió la respuesta, no el cobro: charge-1 ya estaba hecho antes del corte.",
          },
          {
            say: "1 cobro",
            verdict:
              "Predijiste 1, y así fue: el sistema de pagos reconoció la clave de idempotencia y devolvió charge-1.",
          },
          {
            say: "2 cobros",
            verdict:
              "Predijiste 2. Los dos intentos llevan la misma clave de idempotencia: el sistema de pagos la reconoció y devolvió charge-1.",
          },
        ],
      },
    },
    memory: "Recibió:",
    pending: { running: "En curso", backoff: "En 5\u00a0segundos" },
    events: {
      WorkflowExecutionStarted: "Empezó el cobro",
      WorkflowTaskScheduled: "El servicio pidió un Worker",
      WorkflowTaskStarted: "Un Worker tomó el código",
      WorkflowTaskCompleted: "El Worker dijo qué sigue",
      "ActivityTaskScheduled chargeCard": "Se pidió el cobro",
      "ActivityTaskStarted chargeCard": "Un Worker tomó el cobro",
      "ActivityTaskCompleted chargeCard": "El cobro salió bien",
      WorkflowExecutionCompleted: "Terminó el cobro",
    },
    world: {
      title: "Sistema de pagos",
      note: "De otra empresa, por la red. Temporal no guarda lo que pasa acá.",
      charges: "Cobros que hizo el sistema de pagos",
      empty: "Ningún cobro todavía.",
      key: "clave de idempotencia",
      total: "Cobrado a la tarjeta: {total}\u00a0USD",
    },
    stories: {
      "lost-answer": [
        {
          did: "Falta cobrar la reparación 17.",
          changed: [
            "Código: envía la solicitud; la respuesta se va a perder.",
            "Sistema de pagos: ningún cobro, 0 USD.",
            "Historial: vacío.",
          ],
          why: "chargeCard va a cobrarle 85 USD al cliente.",
        },
        {
          did: "Iniciaste el cobro.",
          changed: [
            "Código: el Worker A envía la solicitud, intento 1.",
            "Historial: nuevos Events 1 y 5, “Se pidió el cobro”.",
            "Sistema de pagos: ningún cobro todavía.",
          ],
        },
        {
          did: "Cortaste la conexión después del cobro.",
          changed: [
            "Sistema de pagos: nuevo cobro, charge-1, 85 USD.",
            "Worker: recibió un error, fetch failed.",
            "Historial: igual. Intento 2 en 5 segundos.",
          ],
          why: "El cobro se hizo, y de tu lado nadie lo sabe.",
        },
        {
          did: "Pasaron 5 segundos.",
          changed: [
            "Reloj: terminó la pausa entre intentos.",
            "Código: A envía la misma solicitud, intento 2.",
            "Historial: igual.",
          ],
        },
        {
          did: "chargeCard terminó.",
          changed: [
            "Sistema de pagos: nuevo cobro, charge-2. Ahora suman 170 USD.",
            "Worker: recibió charge-2.",
            "Historial: nuevos Events 6 y 7, 'charge-2'.",
          ],
          why: "Para el sistema de pagos son dos solicitudes distintas.",
        },
        {
          did: "El Workflow terminó.",
          changed: [
            "Historial: nuevo Event 11, “Terminó el cobro”.",
            "Sistema de pagos: igual, 2 cobros.",
          ],
          why: "El historial guarda un resultado; no cuenta cobros.",
        },
      ],
      "lost-request": [
        {
          did: "Falta cobrar la reparación 17.",
          changed: [
            "Código: envía la solicitud, que se va a perder en la red.",
            "Sistema de pagos: ningún cobro, 0 USD.",
            "Historial: vacío.",
          ],
          why: "chargeCard va a cobrarle 85 USD al cliente.",
        },
        {
          did: "Iniciaste el cobro.",
          changed: [
            "Código: el Worker A envía la solicitud, intento 1.",
            "Historial: nuevos Events 1 y 5, “Se pidió el cobro”.",
            "Sistema de pagos: ningún cobro todavía.",
          ],
        },
        {
          did: "Cortaste la conexión: la solicitud no llegó.",
          changed: [
            "Sistema de pagos: igual, ningún cobro.",
            "Worker: recibió un error, fetch failed.",
            "Historial: igual. Intento 2 en 5 segundos.",
          ],
          why: "Para el Worker es el mismo error que si se pierde la respuesta.",
        },
        {
          did: "Pasaron 5 segundos.",
          changed: [
            "Reloj: terminó la pausa entre intentos.",
            "Código: A envía la misma solicitud, intento 2.",
            "Historial: igual.",
          ],
        },
        {
          did: "chargeCard terminó.",
          changed: [
            "Sistema de pagos: nuevo cobro, charge-1, 85 USD.",
            "Worker: recibió charge-1.",
            "Historial: nuevos Events 6 y 7, 'charge-1'.",
          ],
          why: "Es el primer cobro: el intento 1 nunca llegó.",
        },
        {
          did: "El Workflow terminó.",
          changed: [
            "Historial: nuevo Event 11, “Terminó el cobro”.",
            "Sistema de pagos: igual, 1 cobro.",
          ],
        },
      ],
      "with-key": [
        {
          did: "Falta cobrar la reparación 17.",
          changed: [
            "Código: envía una clave de idempotencia; la respuesta se va a perder.",
            "Sistema de pagos: ningún cobro, 0 USD.",
            "Historial: vacío.",
          ],
          why: "La clave sale de la reparación: es la misma en todos los intentos.",
        },
        {
          did: "Iniciaste el cobro.",
          changed: [
            "Código: A envía la clave de idempotencia repair-17-charge con la solicitud.",
            "Historial: nuevos Events 1 y 5, “Se pidió el cobro”.",
            "Sistema de pagos: ningún cobro todavía.",
          ],
        },
        {
          did: "Cortaste la conexión después del cobro.",
          changed: [
            "Sistema de pagos: nuevo cobro, charge-1, con su clave de idempotencia.",
            "Worker: recibió un error, fetch failed.",
            "Historial: igual. Intento 2 en 5 segundos.",
          ],
          why: "El cobro se hizo, y de tu lado nadie lo sabe.",
        },
        {
          did: "Pasaron 5 segundos.",
          changed: [
            "Reloj: terminó la pausa entre intentos.",
            "Código: la misma solicitud, con la misma clave de idempotencia, intento 2.",
            "Historial: igual.",
          ],
        },
        {
          did: "chargeCard terminó.",
          changed: [
            "Sistema de pagos: igual, 1 cobro.",
            "Worker: recibió charge-1.",
            "Historial: nuevos Events 6 y 7, 'charge-1'.",
          ],
          why: "El sistema de pagos reconoció la clave de idempotencia y devolvió charge-1.",
        },
        {
          did: "El Workflow terminó.",
          changed: [
            "Historial: nuevo Event 11, “Terminó el cobro”.",
            "Sistema de pagos: igual, 1 cobro, 85 USD.",
          ],
        },
      ],
    },
  },
  // What the fourth simulator says in its own words: the rest is the same.
  saga: {
    choose: "¿Qué sale mal?",
    compare:
      "En las dos primeras, cada paso anota cómo deshacerse antes de ejecutarse; en la tercera, después. Al final se comparan.",
    chooseHint: "Si elegís otra falla, empieza otra reparación.",
    moments: {
      "card-declined": "Tarjeta rechazada",
      "lost-answer-before": "Respuesta\u00a0perdida, anotando\u00a0antes",
      "lost-answer-after": "Respuesta\u00a0perdida, anotando\u00a0después",
    },
    results: {
      "card-declined": "`undo` con 3, repuesto\u00a0liberado",
      "lost-answer-before": "`undo` con 1, repuesto\u00a0liberado",
      "lost-answer-after": "`undo` vacía, repuesto\u00a0reservado",
    },
    preview: {
      "card-declined": "Rechazada",
      "lost-answer-before": "Sin respuesta",
      "lost-answer-after": "Sin respuesta",
    },
    run: "Falla {number} de {total}:",
    turn: "falla",
    status: {
      ready: "Worker {worker}, esperando",
      running: "Worker {worker}, ejecutando",
      failed: "Worker {worker}, con un error",
      exhausted: "Worker {worker}, con un error",
      undoing: "Worker {worker}, deshaciendo",
      empty: "Worker {worker}, ejecutando",
      undone: "Worker {worker}, esperando",
      done: "Terminado, con un error",
    },
    actions: {
      begin: {
        label: "Iniciar la reparación",
        hint: "Reserva el repuesto, agenda la visita y cobra, en ese orden.",
      },
      finish: { label: "Dejar que {activity} termine" },
      decline: {
        label: "Rechazar la tarjeta",
        hint: "El sistema de pagos no cobra nada.",
      },
      cut: {
        label: "Cortar la conexión",
        hint: "Se corta después de que el proveedor reserva.",
      },
      retry: {
        label: "Dejar pasar los reintentos",
        hint: "`reservePart` tiene 10 segundos en total, con sus reintentos. Ese plazo es su `scheduleToCloseTimeout`.",
      },
      catch: { label: "Dejar que el código siga", hint: "El error lleva el código al `catch`." },
      end: { label: "Dejar que el código termine" },
      again: {
        "card-declined": "Probar con la tarjeta rechazada",
        "lost-answer-before": "Probar perdiendo la respuesta",
        "lost-answer-after": "Probar anotando después",
      },
      explain: {
        label: "Leer la explicación",
        hint: "Un paso que falló puede haber ocurrido igual. Anotá cómo deshacerlo antes de ejecutarlo.",
      },
    },
    marks: { now: "en curso", ran: "ejecutado", read: "leído del historial", died: "falló" },
    // The Event a line of the code left, for whoever hears its mark.
    column: "Event {id}",
    changed: "línea movida",
    // The lines of the code that are drawn as one.
    joined: "…: si falla, lo escribe en el log y sigue",
    // The list the Workflow keeps: its name in the code is `undo`.
    list: {
      empty: "vacía",
      reversed: "dada vuelta",
      noted: "anotada",
      now: "en curso",
      ran: "hecha",
    },
    predictions: {
      "card-declined": {
        ask: "El sistema de pagos rechazó la tarjeta. ¿Qué Activity se ejecuta justo después?",
        answers: [
          {
            say: "`refundCard`",
            verdict:
              "Predijiste `refundCard`, y así fue: está en la lista aunque el cobro falló, porque se anotó antes.",
          },
          {
            say: "`cancelTechnician`",
            verdict:
              "Predijiste `cancelTechnician`. Primero va `refundCard`, que se anotó antes del cobro.",
          },
          {
            say: "`releasePart`",
            verdict:
              "Predijiste `releasePart`. Fue la primera que entró, y se empieza por la última: va al final.",
          },
        ],
      },
      "lost-answer-before": {
        ask: "La conexión se va a cortar en todos los intentos. ¿Cómo queda el repuesto al final?",
        answers: [
          {
            say: "Sin reservar",
            verdict:
              "Predijiste “sin reservar”. `reservePart` falló, pero el proveedor ya había reservado: `releasePart` tuvo que liberarlo.",
          },
          {
            say: "Reservado",
            verdict:
              "Predijiste “reservado”. Lo estuvo hasta recién: el `catch` encontró `releasePart` en la lista y lo liberó.",
          },
          {
            say: "Reservado y después liberado",
            verdict:
              "Predijiste “reservado y después liberado”, y así fue: `releasePart` ya estaba anotada cuando `reservePart` falló.",
          },
        ],
      },
      "lost-answer-after": {
        ask: "La conexión se va a cortar en todos los intentos. ¿Cómo queda el repuesto al final?",
        answers: [
          {
            say: "Sin reservar",
            verdict:
              "Predijiste “sin reservar”. `reservePart` falló, pero el proveedor ya había reservado, y nadie lo va a liberar.",
          },
          {
            say: "Reservado",
            verdict:
              "Predijiste “reservado”, y así fue: `releasePart` nunca llegó a la lista.",
          },
          {
            say: "Reservado y después liberado",
            verdict:
              "Predijiste “reservado y después liberado”. Eso pasa si `releasePart` se anota antes de la reserva. Acá se anota después.",
          },
        ],
      },
    },
    attempt: "`{activity}`, intento {attempt}",
    pending: { running: "En curso", backoff: "En 1\u00a0segundo" },
    events: {
      WorkflowExecutionStarted: "Empezó la reparación",
      WorkflowTaskScheduled: "El servicio pidió un Worker",
      WorkflowTaskStarted: "Un Worker tomó el código",
      WorkflowTaskCompleted: "El Worker dijo qué sigue",
      "ActivityTaskScheduled reservePart": "Se pidió la reserva",
      "ActivityTaskStarted reservePart": "Un Worker tomó la reserva",
      "ActivityTaskCompleted reservePart": "El repuesto quedó reservado",
      "ActivityTaskFailed reservePart": "Falló la reserva",
      "ActivityTaskScheduled bookTechnician": "Se pidió la visita",
      "ActivityTaskStarted bookTechnician": "Un Worker tomó la visita",
      "ActivityTaskCompleted bookTechnician": "La visita quedó agendada",
      "ActivityTaskScheduled chargeCard": "Se pidió el cobro",
      "ActivityTaskStarted chargeCard": "Un Worker tomó el cobro",
      "ActivityTaskFailed chargeCard": "Falló el cobro",
      "ActivityTaskScheduled refundCard": "Se pidió la devolución",
      "ActivityTaskStarted refundCard": "Un Worker tomó la devolución",
      "ActivityTaskCompleted refundCard": "Terminó la devolución",
      "ActivityTaskScheduled cancelTechnician": "Se pidió cancelar la visita",
      "ActivityTaskStarted cancelTechnician": "Un Worker tomó la cancelación",
      "ActivityTaskCompleted cancelTechnician": "La visita quedó cancelada",
      "ActivityTaskScheduled releasePart": "Se pidió liberar el repuesto",
      "ActivityTaskStarted releasePart": "Un Worker tomó la liberación",
      "ActivityTaskCompleted releasePart": "El repuesto quedó liberado",
      WorkflowExecutionFailed: "Falló la reparación",
    },
    world: {
      title: "Afuera de Temporal",
      note: "Sistemas de otros, por la red.",
      // Beside what a step touched.
      changed: "Cambió",
      // Each one is also a place where a step changes something.
      systems: { part: "Proveedor", visit: "Técnico", card: "Sistema de pagos" },
      states: {
        part: {
          none: "Nada reservado",
          reserved: "Repuesto reservado",
          released: "Repuesto liberado",
        },
        visit: { none: "Nada agendado", booked: "Visita agendada", canceled: "Visita cancelada" },
        card: { none: "Nada cobrado", declined: "Tarjeta rechazada" },
      },
    },
    stories: {
      "card-declined": [
        {
          did: "La reparación 17 está por empezar.",
          changed: [
            "Código: antes de pedir cada paso, anota en `undo` cómo deshacerlo.",
            "Afuera de Temporal: nada reservado, agendado ni cobrado.",
            "Historial: vacío.",
          ],
          why: "El sistema de pagos va a rechazar la tarjeta, en el tercer paso.",
        },
        {
          did: "Iniciaste la reparación.",
          changed: [
            "Memoria: `undo` suma `releasePart`, que libera el repuesto.",
            "Código: recién después pide `reservePart`.",
            "Historial: nuevos Events 1 y 5, “Se pidió la reserva”.",
          ],
          why: "Se anota antes de saber si la reserva sale bien.",
        },
        {
          did: "`reservePart` terminó.",
          changed: [
            "Proveedor: reservó el repuesto.",
            "Memoria: `undo` suma `cancelTechnician`, que cancela la visita.",
            "Historial: nuevos Events 7 y 11, “Se pidió la visita”.",
          ],
          why: "Otra vez, primero se anota y después se pide `bookTechnician`.",
        },
        {
          did: "`bookTechnician` terminó.",
          changed: [
            "Técnico: tiene la visita agendada.",
            "Memoria: `undo` suma `refundCard`, que devuelve el cobro.",
            "Historial: nuevos Events 13 y 17, “Se pidió el cobro”.",
          ],
          why: "`refundCard` entra en la lista antes del cobro.",
        },
        {
          did: "Rechazaste la tarjeta.",
          changed: [
            "Sistema de pagos: no cobró nada.",
            "Worker: recibió un error, `Card declined`.",
            "Historial: nuevo Event 19, “Falló el cobro”.",
          ],
          why: "El repuesto sigue reservado y la visita, agendada.",
        },
        {
          did: "El `catch` dio vuelta la lista.",
          changed: [
            "Memoria: `undo` empieza ahora por `refundCard`, la última que entró.",
            "Código: pide `refundCard`.",
            "Historial: nuevo Event 23, “Se pidió la devolución”.",
          ],
          why: "`refundCard` está en la lista aunque el cobro falló.",
        },
        {
          did: "`refundCard` terminó.",
          changed: [
            "Sistema de pagos: igual, no había ningún cobro que devolver.",
            "Memoria: `refundCard`, hecha. Sigue `cancelTechnician`.",
            "Historial: nuevos Events 25 y 29, “Se pidió cancelar la visita”.",
          ],
          why: "No encontrar nada que deshacer no es un error.",
        },
        {
          did: "`cancelTechnician` terminó.",
          changed: [
            "Técnico: ya no tiene la visita.",
            "Memoria: `cancelTechnician`, hecha. Sigue `releasePart`.",
            "Historial: nuevos Events 31 y 35, “Se pidió liberar el repuesto”.",
          ],
          why: "Se deshace del último paso al primero.",
        },
        {
          did: "`releasePart` terminó.",
          changed: [
            "Proveedor: liberó el repuesto.",
            "Memoria: `releasePart`, hecha. No queda ninguna.",
            "Historial: nuevo Event 37, “El repuesto quedó liberado”.",
          ],
          why: "Ya no queda nada reservado, agendado ni cobrado.",
        },
        {
          did: "El código volvió a lanzar el error.",
          changed: [
            "Código: `throw err` lanza el mismo error, `Card declined`.",
            "Historial: nuevo Event 41, “Falló la reparación”.",
          ],
          why: "Sin ese `throw`, la reparación figuraría como completada.",
        },
      ],
      "lost-answer-before": [
        {
          did: "La reparación 17 está por empezar.",
          changed: [
            "Código: antes de pedir cada paso, anota en `undo` cómo deshacerlo.",
            "Afuera de Temporal: nada reservado, agendado ni cobrado.",
            "Historial: vacío.",
          ],
          why: "El proveedor va a reservar el repuesto, pero su respuesta se va a perder.",
        },
        {
          did: "Iniciaste la reparación.",
          changed: [
            "Memoria: `undo` suma `releasePart`, que libera el repuesto.",
            "Código: recién después pide `reservePart`.",
            "Historial: nuevos Events 1 y 5, “Se pidió la reserva”.",
          ],
          why: "Se anota antes de saber si la reserva sale bien.",
        },
        {
          did: "Cortaste la conexión después de la reserva.",
          changed: [
            "Proveedor: reservó el repuesto.",
            "Worker: recibió un error, `other side closed`.",
            "Historial: igual. Intento 2 en 1 segundo.",
          ],
          why: "La reserva se hizo, y de tu lado nadie lo sabe.",
        },
        {
          did: "Fallaron los intentos 2, 3 y 4.",
          changed: [
            "Proveedor: igual, una sola reserva, por la clave de idempotencia.",
            "Worker: recibió el mismo error cada vez.",
            "Historial: nuevos Events 6 y 7, “Falló la reserva”.",
          ],
          why: "El intento 5 no entraba en los 10 segundos.",
        },
        {
          did: "El `catch` encontró `releasePart` en la lista.",
          changed: [
            "Memoria: `releasePart` está en `undo` desde antes de la reserva.",
            "Código: pide `releasePart`.",
            "Historial: nuevo Event 11, “Se pidió liberar el repuesto”.",
          ],
          why: "Está anotada aunque `reservePart` falló.",
        },
        {
          did: "`releasePart` terminó.",
          changed: [
            "Proveedor: liberó el repuesto.",
            "Memoria: `releasePart`, hecha.",
            "Historial: nuevo Event 13, “El repuesto quedó liberado”.",
          ],
          why: "`reservePart` había fallado, pero la reserva existía.",
        },
        {
          did: "El código volvió a lanzar el error.",
          changed: [
            "Código: `throw err` lanza el mismo error, `other side closed`.",
            "Historial: nuevo Event 17, “Falló la reparación”.",
          ],
          why: "La visita y el cobro nunca se pidieron.",
        },
      ],
      "lost-answer-after": [
        {
          did: "La reparación 17 está por empezar.",
          changed: [
            "Código: anota cómo deshacer cada paso recién cuando terminó bien.",
            "Afuera de Temporal: nada reservado, agendado ni cobrado.",
            "Historial: vacío.",
          ],
          why: "La falla es la misma: el proveedor reserva y su respuesta se pierde.",
        },
        {
          did: "Iniciaste la reparación.",
          changed: [
            "Código: pide `reservePart` sin haber anotado nada.",
            "Memoria: `undo` está vacía.",
            "Historial: nuevos Events 1 y 5, “Se pidió la reserva”.",
          ],
          why: "`releasePart` se anota recién cuando `reservePart` termina bien.",
        },
        {
          did: "Cortaste la conexión después de la reserva.",
          changed: [
            "Proveedor: reservó el repuesto.",
            "Worker: recibió un error, `other side closed`.",
            "Historial: igual. Intento 2 en 1 segundo.",
          ],
          why: "La reserva se hizo, y de tu lado nadie lo sabe.",
        },
        {
          did: "Fallaron los intentos 2, 3 y 4.",
          changed: [
            "Proveedor: igual, una sola reserva, por la clave de idempotencia.",
            "Worker: recibió el mismo error cada vez.",
            "Historial: nuevos Events 6 y 7, “Falló la reserva”.",
          ],
          why: "El intento 5 no entraba en los 10 segundos.",
        },
        {
          did: "El `catch` encontró la lista vacía.",
          changed: [
            "Memoria: `undo` sigue vacía, porque `reservePart` nunca terminó bien.",
            "Código: no tiene ninguna Activity que pedir.",
            "Proveedor: igual, el repuesto sigue reservado.",
          ],
          why: "El `catch` solo deshace lo que está en la lista.",
        },
        {
          did: "El código volvió a lanzar el error.",
          changed: [
            "Código: `throw err` lanza el mismo error, `other side closed`.",
            "Historial: nuevo Event 11, “Falló la reparación”.",
          ],
          why: "Para el historial, la reserva falló. Nadie sabe que hay que liberarla.",
        },
      ],
    },
  },
  // What the fifth simulator says in its own words: the rest is the same.
  replayTest: {
    choose: "¿Qué cambio probás antes de desplegar?",
    compare: "Los tres se prueban con los mismos historiales. Al final se comparan.",
    chooseHint: "Si elegís otro cambio, empieza otra prueba.",
    moments: {
      "order-first": "Cambio A: pedir el repuesto antes",
      "charge-first": "Cambio B: cobrar antes de pedir",
      "higher-price": "Cambio C: sumar 15\u00a0USD al cobro",
    },
    results: {
      "order-first": "Falla el replay de los dos, en el Event 11",
      "charge-first": "Falla el replay de repair-18, en el Event 17",
      "higher-price": "Solo falla npm test",
    },
    preview: {
      "order-first": "Se adelanta",
      "charge-first": "Se adelanta",
      "higher-price": "Suma 15\u00a0USD",
    },
    run: "{number} de {total},",
    another: "Elegir otro",
    turn: "cambio",
    status: {
      ready: "Código original",
      tested: "npm test terminó",
      replay: "replay.ts: {file}",
      passed: "ok {file}",
      failed: "FAIL {file}",
      done: "replay.ts terminó",
    },
    actions: {
      ready: { label: "Ejecutar npm test con el cambio" },
      tested: {
        label: "Ejecutar replay.ts",
        hint: "replay.ts ejecuta el código nuevo contra cada historial.",
      },
      follow: {
        wait: "Dejar que el código llegue a la espera",
        step: "Dejar que el código llegue a {activity}",
      },
      next: { label: "Seguir con repair-18" },
      finish: { label: "Dejar que replay.ts termine" },
      again: {
        "order-first": "Probar el cambio A",
        "charge-first": "Probar el cambio B",
        "higher-price": "Probar el cambio C",
      },
      explain: {
        label: "Leer la explicación",
        hint: "npm test prueba una reparación nueva: solo falló con C. El replay prueba si las que ya empezaron pueden seguir, y solo hasta donde llegó cada historial.",
      },
    },
    marks: { now: "en curso", ran: "ejecutado", read: "coincide", died: "no coincide" },
    read: "coincide",
    changed: "línea cambiada",
    // The two columns next to the code, and the blocks that are closed in it.
    repairs: "17 y 18: reparaciones",
    closed: "sin cambios",
    predictions: {
      "order-first": {
        ask: "¿Con qué historiales falla replay.ts?",
        answers: [
          {
            say: "Ninguno",
            verdict:
              "Predijiste “ninguno”. Fallan los dos: en el Event 11 tienen la espera, y ahí el código nuevo pide orderPart.",
          },
          {
            say: "Solo repair-17",
            verdict:
              "Predijiste solo repair-17. También falla repair-18: ya terminó, pero esperó antes de pedir el repuesto.",
          },
          {
            say: "Solo repair-18",
            verdict:
              "Predijiste solo repair-18. También falla repair-17: ya está en la espera, y ahí el código nuevo pide orderPart.",
          },
          {
            say: "Los dos",
            verdict:
              "Predijiste los dos, y así fue: en el Event 11 tienen la espera, y ahí el código nuevo pide orderPart.",
          },
        ],
      },
      "charge-first": {
        ask: "¿Con qué historiales falla replay.ts?",
        answers: [
          {
            say: "Ninguno",
            verdict:
              "Predijiste “ninguno”. Falla repair-18: su Event 17 es orderPart, y ahí el código nuevo pide chargeCard.",
          },
          {
            say: "Solo repair-17",
            verdict:
              "Predijiste solo repair-17. Pasa: su historial termina en la espera. Falla repair-18, que ya había pedido el repuesto.",
          },
          {
            say: "Solo repair-18",
            verdict:
              "Predijiste solo repair-18, y así fue: su Event 17 es orderPart, y ahí el código nuevo pide chargeCard.",
          },
          {
            say: "Los dos",
            verdict:
              "Predijiste los dos. repair-17 pasa: su historial termina en la espera, y lo que sigue es trabajo nuevo.",
          },
        ],
      },
      "higher-price": {
        ask: "¿Con qué historiales falla replay.ts?",
        answers: [
          {
            say: "Ninguno",
            verdict:
              "Predijiste “ninguno”, y así fue: el replay compara qué pasos pide el código y en qué orden, no con qué datos.",
          },
          {
            say: "Solo repair-17",
            verdict:
              "Predijiste solo repair-17. Pasan los dos: su historial no llega al cobro, y el replay no compara los montos.",
          },
          {
            say: "Solo repair-18",
            verdict:
              "Predijiste solo repair-18. Su Event 23 guarda 120 y el código pide 135, pero el replay no compara los datos.",
          },
          {
            say: "Los dos",
            verdict:
              "Predijiste los dos. El replay no compara los montos: chargeCard sigue en el mismo lugar, y por eso coincide.",
          },
        ],
      },
    },
    historyTitle: "Historial guardado en {file}",
    historyShort: "{file}",
    events: {
      WorkflowExecutionStarted: "Empezó la reparación",
      WorkflowTaskScheduled: "El servicio pidió un Worker",
      WorkflowTaskStarted: "Un Worker tomó el código",
      WorkflowTaskCompleted: "El Worker dijo qué sigue",
      "ActivityTaskScheduled createQuote": "Se pidió createQuote",
      "ActivityTaskStarted createQuote": "Un Worker tomó createQuote",
      "ActivityTaskCompleted createQuote": "createQuote terminó",
      TimerStarted: "Empezó la espera de 3\u00a0días",
      WorkflowExecutionSignaled: "Llegó la Signal approve",
      TimerCanceled: "Se canceló la espera de 3\u00a0días",
      "ActivityTaskScheduled orderPart": "Se pidió orderPart",
      "ActivityTaskStarted orderPart": "Un Worker tomó orderPart",
      "ActivityTaskCompleted orderPart": "orderPart terminó",
      "ActivityTaskScheduled chargeCard": "Se pidió chargeCard, con 120\u00a0USD",
      "ActivityTaskStarted chargeCard": "Un Worker tomó chargeCard",
      "ActivityTaskCompleted chargeCard": "chargeCard terminó",
      WorkflowExecutionCompleted: "Terminó la reparación",
    },
    // Too many to name them: the first steps show all of them.
    already: ["Otro Event", "Otros {count} Events"],
    note: "Simulación guiada. Los historiales se grabaron en un servidor real, y los resultados son los que dieron los dos tests.",
    transcript: "Leer las tres pruebas como texto, con su resultado",
    noScript:
      "Sin JavaScript no se puede avanzar. Abajo están las tres pruebas, contadas paso a paso.",
    stories: {
      "order-first": [
        {
          did: "Falta probar el cambio A.",
          changed: [
            "Código: orderPart va después de la espera.",
            "repair-18: terminó. La espera es el Event 11 y orderPart, el 17.",
            "repair-17: igual hasta el Event 11. Sigue en la espera.",
          ],
          why: "El cambio A adelanta orderPart, para que el repuesto llegue antes.",
        },
        {
          did: "Ejecutaste npm test y pasó.",
          changed: [
            "Código: orderPart quedó antes de la espera.",
            "npm test: esperaba un cobro de 120, y fue de 120.",
            "Historiales: sin cambios. El test empieza con uno vacío.",
          ],
          why: "Falta saber si las reparaciones que ya empezaron pueden seguir.",
        },
        {
          did: "Ejecutaste replay.ts con repair-17.",
          changed: [
            "Código: empieza desde arriba y pide createQuote.",
            "Historial: también empieza por createQuote. Coincide el Event 5.",
            "Memoria: price = 120. Se lee el Event 7.",
          ],
          why: "No se ejecuta ninguna Activity: el resultado ya está guardado.",
        },
        {
          did: "El código llegó a orderPart.",
          changed: [
            "Código: pide orderPart.",
            "Historial: en ese lugar tiene la espera. No coincide el Event 11.",
            "replay.ts: FAIL repair-17.json",
          ],
          why: "El replay compara paso por paso, y el segundo ya no es el mismo.",
        },
        {
          did: "replay.ts siguió con repair-18.",
          changed: [
            "Código: vuelve a empezar desde arriba.",
            "Historial: ahora, el de repair-18. Coincide el Event 5.",
            "Memoria: price = 120. Se lee el Event 7.",
          ],
          why: "Que un historial falle no frena el resto: se prueban todos.",
        },
        {
          did: "El código llegó a orderPart.",
          changed: [
            "Código: pide orderPart.",
            "Historial: también tiene la espera en ese lugar. No coincide el Event 11.",
            "replay.ts: FAIL repair-18.json",
          ],
          why: "repair-18 ya terminó, pero también esperó antes de pedir el repuesto.",
        },
        {
          did: "replay.ts terminó con código de salida 1.",
          changed: [
            "replay.ts: fallaron los dos historiales.",
            "CI: el paso falla y el cambio no se despliega.",
          ],
          why: "npm test no podía verlo: empieza una reparación nueva, con el código nuevo.",
        },
      ],
      "charge-first": [
        {
          did: "Falta probar el cambio B.",
          changed: [
            "Código: chargeCard va después de orderPart.",
            "repair-18: terminó. orderPart es el Event 17 y chargeCard, el 23.",
            "repair-17: igual hasta el Event 11. Sigue en la espera.",
          ],
          why: "El cambio B adelanta chargeCard, para no comprar repuestos que nadie pagó.",
        },
        {
          did: "Ejecutaste npm test y pasó.",
          changed: [
            "Código: chargeCard quedó antes de orderPart.",
            "npm test: esperaba un cobro de 120, y fue de 120.",
            "Historiales: sin cambios. El test empieza con uno vacío.",
          ],
          why: "Falta saber si las reparaciones que ya empezaron pueden seguir.",
        },
        {
          did: "Ejecutaste replay.ts con repair-17.",
          changed: [
            "Código: empieza desde arriba y pide createQuote.",
            "Historial: también empieza por createQuote. Coincide el Event 5.",
            "Memoria: price = 120. Se lee el Event 7.",
          ],
          why: "No se ejecuta ninguna Activity: el resultado ya está guardado.",
        },
        {
          did: "El código llegó a la espera.",
          changed: [
            "Código: pide la espera.",
            "Historial: tiene la espera y llega hasta ahí. Coincide el Event 11.",
            "replay.ts: ok repair-17.json",
          ],
          why: "Lo que el código pida después es trabajo nuevo: no hay con qué comparar.",
        },
        {
          did: "replay.ts siguió con repair-18.",
          changed: [
            "Código: vuelve a empezar desde arriba.",
            "Historial: ahora, el de repair-18. Coincide el Event 5.",
            "Memoria: price = 120. Se lee el Event 7.",
          ],
          why: "Cada historial se prueba por separado, desde el principio.",
        },
        {
          did: "El código llegó a la espera.",
          changed: [
            "Código: pide la espera.",
            "Historial: coincide el Event 11. Se lee el Event 12, la aprobación.",
          ],
          why: "repair-18 sí se aprobó: el código sigue después de la espera.",
        },
        {
          did: "El código llegó a chargeCard.",
          changed: [
            "Código: pide chargeCard.",
            "Historial: en ese lugar tiene orderPart. No coincide el Event 17.",
            "replay.ts: FAIL repair-18.json",
          ],
          why: "repair-18 ya pidió el repuesto: ese paso no puede cambiar de lugar.",
        },
        {
          did: "replay.ts terminó con código de salida 1.",
          changed: [
            "replay.ts: pasó repair-17 y falló repair-18.",
            "CI: el paso falla y el cambio no se despliega.",
          ],
          why: "Sin repair-18 habría pasado: repair-17 no llega hasta ese cambio.",
        },
      ],
      "higher-price": [
        {
          did: "Falta probar el cambio C.",
          changed: [
            "Código: chargeCard cobra el presupuesto.",
            "repair-18: terminó. chargeCard es el Event 23, con 120 USD.",
            "repair-17: igual hasta el Event 11. Sigue en la espera.",
          ],
          why: "El cambio C suma 15 USD de diagnóstico a cada cobro.",
        },
        {
          did: "Ejecutaste npm test y falló.",
          changed: [
            "Código: chargeCard cobra price + 15.",
            "npm test: esperaba un cobro de 120, y fue de 135.",
            "Historiales: sin cambios. El test empieza con uno vacío.",
          ],
          why: "Falta saber si las reparaciones que ya empezaron pueden seguir.",
        },
        {
          did: "Ejecutaste replay.ts con repair-17.",
          changed: [
            "Código: empieza desde arriba y pide createQuote.",
            "Historial: también empieza por createQuote. Coincide el Event 5.",
            "Memoria: price = 120. Se lee el Event 7.",
          ],
          why: "No se ejecuta ninguna Activity: el resultado ya está guardado.",
        },
        {
          did: "El código llegó a la espera.",
          changed: [
            "Código: pide la espera.",
            "Historial: tiene la espera y llega hasta ahí. Coincide el Event 11.",
            "replay.ts: ok repair-17.json",
          ],
          why: "Lo que el código pida después es trabajo nuevo: no hay con qué comparar.",
        },
        {
          did: "replay.ts siguió con repair-18.",
          changed: [
            "Código: vuelve a empezar desde arriba.",
            "Historial: ahora, el de repair-18. Coincide el Event 5.",
            "Memoria: price = 120. Se lee el Event 7.",
          ],
          why: "Cada historial se prueba por separado, desde el principio.",
        },
        {
          did: "El código llegó a la espera.",
          changed: [
            "Código: pide la espera.",
            "Historial: coincide el Event 11. Se lee el Event 12, la aprobación.",
          ],
          why: "repair-18 sí se aprobó: el código sigue después de la espera.",
        },
        {
          did: "El código llegó a orderPart.",
          changed: [
            "Código: pide orderPart.",
            "Historial: coincide el Event 17. Se lee el Event 19: orderPart ya terminó.",
          ],
          why: "Nadie pide otro repuesto: el replay lee, no ejecuta.",
        },
        {
          did: "El código llegó a chargeCard.",
          changed: [
            "Código: pide chargeCard, con 135.",
            "Historial: tiene chargeCard, con 120. Coincide el Event 23.",
            "replay.ts: ok repair-18.json",
          ],
          why: "El replay compara qué pide el código y en qué orden, no con qué datos.",
        },
        {
          did: "replay.ts terminó con código de salida 0.",
          changed: [
            "replay.ts: pasaron los dos historiales.",
            "CI: el cambio se frena igual, porque npm test falló.",
          ],
          why: "El monto lo mira el test; los pasos y su orden, el replay.",
        },
      ],
    },
  },
  // Progress and the account. "Guardado en…" always says where progress is kept.
  progress: {
    browser: "Guardado en este navegador",
    account: "Guardado en tu cuenta",
    // Signed in, with a change the account has not saved yet.
    waiting: "Guardado en este navegador hasta poder guardarlo en tu cuenta",
    // The browser refused it: its storage is full, or off.
    nowhere: "Este navegador no lo pudo guardar: se pierde al cerrar la página",
    // Instead of any count, once the account's session expired by itself.
    // {signIn} is the text below it: a link, where there is no button beside.
    expired: "Tu sesión venció. Tu progreso sigue guardado en tu cuenta: {signIn} para verlo.",
    signIn: "entrá con Google",
    // Meanwhile, the home page's way into the path.
    enter: "Entrar a tu cuenta",
    summary: "{done} de {total} lecciones completadas",
    continue: "Continuar: {title}",
    // The path: of the whole, of a level and of a lesson.
    next: "Sigue: {lesson}",
    level: "Nivel {number} · {done} de {total} lecciones completadas",
    done: "Completada",
    notDone: "Sin completar",
    nextUp: "Sin completar · es la que sigue",
    // With every lesson done.
    all: "Completaste las {total} lecciones.",
    diploma: "Ver tu diploma",
    path: "Ver el camino",
    // The end of a recap.
    complete: "Marcar la lección como completada",
    completed: "Completaste esta lección.",
    tally: "Llevás {done} de {total}.",
    // The lesson that completes the path, whichever it is: then, what each
    // level leaves. It holds whether the diploma has a name, and so is signed,
    // or not yet. A no-break space keeps the name of a Worker whole.
    finished: "Con esta, las\u00a0{total}. Ya podés tener tu diploma, con tu nombre y la firma de Worker\u00a0B.",
    now: "Ahora podés",
    review: "Para seguir, revisá tu propio diseño en la {lesson}.",
    // In that same lesson: its section, by its title.
    reviewHere: "Para seguir, {section}, más arriba en esta página.",
    reviewSection: "revisá tu propio diseño",
    // After `lesson.last`, with lessons left before it.
    left: "Te faltan {left} más atrás",
    leftOne: "Te falta 1 más atrás",
    // After a lesson completed without an account, until it is closed.
    invite: "¿Estudiás en más de un dispositivo? Entrá con Google y tu progreso queda en tu cuenta.",
    dismiss: "No, gracias",
    invitePrivacy: "Qué se guarda: {privacy}.",
  },
  account: {
    // The header's link: to sign in, or to the account once signed in.
    signIn: "Entrar",
    yours: "Cuenta",
    title: "Tu cuenta",
    description: "Entrá con Google para guardar tu progreso y seguir en otro dispositivo.",
    signedOut:
      "Sin cuenta, tu progreso se guarda solo en este navegador. Entrá con Google para guardarlo en tu cuenta y seguir en otro dispositivo.",
    google: "Entrar con Google",
    // Once the session expired, for whoever does not want that account.
    goOn: "Seguir sin cuenta",
    privacy: "Qué se guarda y cómo borrarlo: {privacy}.",
    privacyLink: "privacidad",
    noScript: "Tu cuenta necesita JavaScript.",
    loading: "Buscando tu cuenta…",
    // Google said no, or the person went back.
    failed: "No se pudo entrar con Google. Probá de nuevo.",
    unreachable: "No se pudo conectar con Google. Probá de nuevo en un momento.",
    unavailable: "No se pudo cargar tu cuenta. Tu progreso sigue guardado en este navegador.",
    retry: "Reintentar",
    stillUnavailable: "Sigue sin cargar. Probá de nuevo en un momento.",
    // Read by screen readers only: the count below says it to the rest.
    progress: "Tu progreso",
    // {count} is the text of `count`, large.
    figure: "{count} lecciones completadas",
    count: "{done} de {total}",
    next: "Sigue la lección {number}, del nivel {level}.",
    none: "Todavía no completaste ninguna lección. Se marcan al final de cada repaso.",
    // As `progress.finished`: with a name on the diploma or without.
    finished:
      "Completaste las {total} lecciones el {date}. Ya podés tener tu diploma, con tu nombre y la firma de Worker\u00a0B.",
    levels: "Por nivel",
    // The name of the link to a level, for screen readers.
    level: "Nivel {number}, {name}: {done} de {total} lecciones completadas",
    lessons: "Lecciones completadas",
    lessonsOrder: "De la más reciente a la más vieja.",
    diploma: "Diploma",
    diplomaLeft: "Te faltan {left} lecciones. Cuando estén las {total}, Worker\u00a0B firma tu diploma.",
    diplomaLeftOne: "Te falta 1 lección. Cuando estén las {total}, Worker\u00a0B firma tu diploma.",
    diplomaLink: "Ver cómo viene",
    session: "Sesión",
    signedIn: "Entraste con Google como {email}.",
    signOut: "Cerrar sesión",
    signOutHelp: "Al cerrar sesión se borran de este navegador la copia de tu progreso y el nombre de tu diploma.",
    signOutFailed: "No se pudo cerrar la sesión. Probá de nuevo.",
    // On top, once signed out. The second one, with lessons that never reached
    // the account: the page counts them below, and says where they are.
    out: "Cerraste sesión. Tu progreso sigue guardado en tu cuenta.",
    outExcept:
      "Cerraste sesión. Tu progreso sigue guardado en tu cuenta, menos lo que no llegó a guardarse ahí: es lo que ves abajo.",
    delete: "Borrar mi cuenta",
    deleteTitle: "Borrar tu cuenta",
    deleteLead: "Borra tu nombre, tu mail, tus sesiones y tu progreso. No se puede deshacer.",
    deleteWhat:
      "Se borran tu nombre, tu mail, la dirección de tu foto, tu identificador de Google, tus sesiones y tu progreso. Sin tu progreso, tu diploma vuelve a quedar sin firmar. No se puede deshacer.",
    deleteYes: "Sí, borrar mi cuenta",
    deleteNo: "Cancelar",
    deleted: "Tu cuenta se borró, con todos sus datos.",
    deleteFailed: "No se pudo borrar tu cuenta. Probá de nuevo.",
  },
  // What it says of the reader is the same on the page and on the printed sheet.
  // Never a certificate: `legal` says what it is not.
  diploma: {
    title: "Tu diploma",
    description: "Lo que completaste en Perdura, con tu nombre, para imprimir o guardar como PDF.",
    noScript: "El diploma necesita JavaScript: tu progreso se lee de este navegador.",
    loading: "Buscando tu progreso…",
    // Above the sheet: signed, with only the name left, or with lessons left.
    signed: "Completaste las {total} lecciones. Worker\u00a0B ya firmó.",
    unnamed: "Completaste las {total} lecciones. Escribí tu nombre y Worker\u00a0B firma.",
    left: "Te faltan {left} lecciones. Se completan en cualquier orden: cuando estén las {total}, Worker\u00a0B firma.",
    leftOne: "Te falta 1 lección. Cuando estén las {total}, Worker\u00a0B firma.",
    name: "Tu nombre, como va en el diploma",
    fromAccount: "Viene de tu cuenta de Google. Si lo cambiás acá, el cambio queda solo en este navegador.",
    kept: "Hasta {longest} caracteres. Queda guardado solo en este navegador.",
    drawn:
      "La firma de Worker\u00a0B se dibuja a partir de tu nombre: el mismo nombre da siempre la misma, y si lo cambiás, cambia.",
    noName: "Falta tu nombre.",
    print: "Imprimir o guardar como PDF",
    printing:
      "Va en una hoja A4 horizontal; en papel Carta queda una franja blanca abajo. Si sale vertical o sin el azul, elegí “Horizontal” y activá “Gráficos de fondo” en el diálogo de impresión.",
    missing: "Lo que te falta",
    // The sheet: its name for a screen reader, and then what it says, in order.
    sheet: "Diploma: {name}",
    kind: "Diploma",
    unsigned: "Diploma · sin firmar",
    states: "Perdura deja constancia de que",
    // {training}, {all} and {some} are the texts below, in bold.
    completed: "completó la capacitación {training}: {all} de Perdura.",
    underWay: "va por {some} de la capacitación {training}.",
    training: "“Temporal, de cero a producción”",
    all: "las {total} lecciones",
    some: "{done} de las {total} lecciones",
    saved: "Lo que quedó guardado",
    levels: "{count} niveles: {names}.",
    finished: "Terminó el",
    notYet: "Todavía no",
    status: "Estado",
    whole: "Completado: {total} de {total}\u00a0lecciones",
    part: "En curso: {done} de {total}\u00a0lecciones",
    signature: "Firma",
    drawing: "Firma de Worker B",
    role: "Siguió desde el último paso guardado",
    signs: "Worker\u00a0B firma cuando estén las {total}",
    signsNamed: "Worker\u00a0B firma cuando esté tu nombre",
    // Always there. {standing} is in bold, and {says} one of the last two: the
    // first is true only with every lesson done.
    legal:
      "{standing}: no es un título ni una certificación. Perdura es un proyecto independiente, no está afiliado a Temporal Technologies ni cuenta con su respaldo. Este diploma dice una sola cosa: {says}.",
    standing: "Sin validez legal ni académica",
    says: "que esta persona marcó como completadas las {total} lecciones",
    saysPart: "cuántas lecciones marcó esta persona como completadas",
  },
  privacyLink: "Privacidad",
  privacyPage: {
    title: "Privacidad",
    description: "Qué guarda Perdura, dónde y para qué, y cómo borrarlo.",
    lead: "Perdura se lee entero sin cuenta. Si entrás con Google, guarda quién sos y qué lecciones completaste.",
    without: "Sin cuenta",
    withoutText:
      "Las lecciones que marcás como completadas se guardan en este navegador, en su almacenamiento local, y no salen de tu dispositivo. El sitio no te deja cookies.",
    tab: "Mientras la pestaña está abierta, el navegador recuerda también lo que elegiste en las preguntas y lo que recorriste en los simuladores. Al cerrarla, se borra.",
    name: "El nombre que escribís para tu diploma también queda solo en este navegador, tengas cuenta o no. El sitio no lo recibe, ni lo pone en la dirección de una página.",
    with: "Con cuenta",
    asked: "A Google se le piden solo los permisos {scopes}: saber quién sos, tu mail, tu nombre y tu foto.",
    stored: "El sitio guarda:",
    items: [
      "tu nombre y tu mail, y si Google verificó ese mail",
      "la dirección de tu foto en Google",
      "tu identificador de Google",
      // The dates of the user and of its link to Google, which every sign-in updates.
      "cuándo se creó tu cuenta, cuándo cambió y cuándo entraste por última vez",
      "tus sesiones: un código para cada una, cuándo empezó, cuándo se actualizó por última vez y cuándo vence",
      "las lecciones que completaste, con su fecha",
    ],
    cookies:
      "Una cookie mantiene tu sesión abierta: vence a los 7 días y se renueva mientras usás el sitio. Mientras entrás, otra cookie, cifrada, guarda por 10 minutos lo que hace falta para recibir la respuesta de Google.",
    photo: "La página de tu cuenta muestra tu foto: tu navegador se la pide directamente a Google.",
    purpose:
      "Todo lo demás sirve para que tu progreso te siga a otro dispositivo. Tu nombre, además, aparece ya escrito en tu diploma.",
    not: "Lo que no se guarda",
    notItems: [
      "tu dirección IP ni tu navegador",
      "los tokens de Google: el sitio nunca actúa en Google en tu nombre",
      "nada con fines publicitarios: el sitio no tiene anuncios ni herramientas de analítica",
    ],
    where: "Dónde",
    whereText: "En una base de datos Postgres de Neon. El sitio está alojado en Vercel.",
    delete: "Cómo borrarlo",
    deleteText:
      "En {account}, “Borrar mi cuenta” borra al momento tu usuario, tus sesiones, tu vínculo con Google y tu progreso. No se puede deshacer.",
    // What src/progress/store.ts leaves in the browser.
    deleteHere:
      "Al cerrar sesión o borrar la cuenta, este navegador borra también su copia de tu progreso y el nombre de tu diploma. Si tu sesión vence, los borra la próxima vez que abrís una página con tu progreso, y anota que venció para avisarte. Esa nota se va cuando entrás o elegís “Seguir sin cuenta”.",
    deleteLeft:
      "Las lecciones que tu cuenta no llegó a recibir quedan en el navegador, para que no las pierdas. Si borrás la cuenta, esas también se borran. Lo que se guardó sin cuenta se va al borrar los datos del sitio en tu navegador.",
    accountLink: "tu cuenta",
    who: "Quién lo hace",
    whoText:
      "Perdura es un proyecto independiente y open source: no es una empresa y no está afiliado a Temporal Technologies. Para cualquier pregunta sobre tus datos, abrí un issue en {repository}.",
    repository: "su repositorio de GitHub",
    reviewed: "Revisado el {date}.",
  },
};

export type Dictionary = typeof es;
