export const es = {
  languageName: "Español",
  languageNav: "Idioma",
  mainNav: "Principal",
  skip: "Ir al contenido",
  title: "Perdura: aprende Temporal de cero a producción",
  description:
    "Sitio independiente para aprender Temporal.io en español e inglés, con ejemplos en TypeScript que puedes romper.",
  headline: ["El proceso muere.", "El trabajo sigue."],
  home: {
    // What Temporal is, for someone who has never heard of it: in Spanish,
    // "temporal" is a common word too. Then what this site is.
    lead: "Temporal (temporal.io) es una plataforma open source que guarda cada paso de tu código fuera del proceso. Si el proceso muere, otro sigue desde el último paso guardado.",
    site: "Aquí lo aprendes de cero a producción: gratis, en español y en inglés, con ejemplos que puedes romper.",
    // The first lesson, by its title: its number would read as a version.
    start: "Empezar: {title}",
    // The crash of lesson 0.2, only during the wait. What is not here, the
    // home page takes from the lesson's simulator.
    simulator: {
      question: "Si matas el proceso ahora, ¿se vuelve a crear el presupuesto?",
      actions: {
        kill: { label: "Matar el proceso", hint: "Dejará de ejecutar el código y perderá su memoria." },
        start: { label: "Levantar otro proceso", hint: "Le pedirá a Temporal el trabajo pendiente." },
        explain: {
          label: "Ver el simulador completo",
          hint: "Mátalo en otro momento: a veces un paso sí se repite.",
        },
      },
      stories: {
        home: [
          "Un taller crea un presupuesto, espera 3 días y avisa al cliente. El proceso ya creó el presupuesto y está en la espera.",
          "Mataste el proceso durante la espera. Su memoria se perdió; el historial no cambió.",
          "Pasaron los 3 días. Otro proceso, el Worker B, empieza desde la primera línea: no ejecuta createQuote, toma su resultado del Event\u00a07.",
          "La espera tampoco se repite: el Event\u00a012 dice que ya terminó.",
          "El Worker B ejecuta remindCustomer por primera vez. Nada se repitió: el presupuesto ya estaba guardado cuando murió el proceso.",
        ],
      },
      historyTitle: "Historial: los pasos que Temporal guardó",
      // The one place that names the Worker for what it is.
      note: "Temporal guarda este historial fuera de tu proceso, al que llama Worker. Se grabó en un servidor real, con el tiempo comprimido.",
    },
    // Lessons 0.1 and 0.4, side by side.
    compare: {
      title: "Tu cola y un cron, o tres líneas",
      lead: "La misma reparación, escrita de las dos maneras.",
      usual: "Con una cola y un cron",
      steps: [
        { by: "Trabajo en una cola", text: "Crea el presupuesto.", note: "status = 'quoted'" },
        {
          by: "Cron, cada hora",
          text: "Busca los presupuestos que ya cumplieron tres días.",
          note: "lee status y quotedAt",
        },
        { by: "Otro trabajo en la cola", text: "Avisa al cliente.", note: "status = 'reminded'" },
      ],
      usualDies:
        "Si el proceso muere entre crear el presupuesto y anotarlo, la cola reintenta el trabajo entero y crea un segundo presupuesto.",
      temporal: "Con Temporal",
      temporalDies:
        "Si el proceso muere, otro Worker sigue desde el último paso guardado. Un paso que ya está en el historial no se repite.",
      cost: "A cambio, Temporal necesita su propio servicio, que operas tú o pagas en Temporal Cloud, y Workers que alguien despliega y vigila. No siempre conviene: {lesson}.",
    },
    course: {
      title: "Un camino, de cero a producción",
      facts:
        "Gratis y sin cuenta, en español y en inglés. Los historiales que ves se grabaron en un servidor real de Temporal, y el código de {count} de las {total} lecciones se probó con el SDK de TypeScript {sdk} y Temporal Server {server}.",
      levels: "{count} niveles, en orden",
      stages: "{count} etapas en cada lección",
      // One line about each stage, in their order.
      about: {
        idea: "El problema, antes que la herramienta.",
        practice: "Predices qué pasa y lo compruebas.",
        explanation: "Por qué pasó, y qué cuidar en producción.",
        recap: "Preguntas para comprobar y lo que te llevas.",
      },
    },
    begin: "Empieza por lo que ya conoces",
  },
  path: "Camino",
  // The other sections of the header, after the path.
  nav: { reference: "Referencia", search: "Buscar" },
  // A page's name inside a sentence, where it is a link.
  inSentence: { path: "camino", reference: "referencia" },
  pathTitle: "El camino, de cero a producción",
  pathCount: "{total} lecciones en {levels} niveles.",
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
  question: { right: "Así es.", wrong: "No es así." },

  // What each kind of span means, for the legend and for screen readers.
  timeline: {
    wait: "Espera: no se ejecuta nada",
    failed: "Falló o se cortó",
    done: "Terminó",
    lost: "Se ejecutó, pero el servicio no recibió su resultado",
    skipped: "No empezó",
    saved: "en el Temporal Service",
    // The decimal mark of a time: 12,3 or 12.3.
    decimal: ",",
  },

  lesson: {
    number: "Lección {number}",
    // A no-break space: the number never starts a line by itself.
    reference: "lección\u00a0{number}",
    outcome: "Al terminar podrás {outcome}",
    tested: "Probado con el SDK de TypeScript {sdk} y Temporal Server {server}.",
    reviewed: "Revisado el {date}.",
    sources: "Fuentes oficiales",
    // The end of every stage, and of the review line where there is one: a
    // link to a new issue on GitHub, and what it asks of the reader.
    report: "¿Viste un error?",
    reportAccount: "El enlace abre un issue en GitHub; necesitas una cuenta.",
    following: "Continuar",
    next: "Siguiente lección: {number}, {title}",
    last: "Esta es la última lección del camino.",
    backToPath: "Ver el camino completo",
    // The recap's block of links to the reference.
    inReference: "En la referencia",
    newTerms: "Términos nuevos en esta lección",
    sheet: "Para consultar mientras programas, en {sheet}",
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
      "{count} términos de las lecciones, de {first} a {last}, con la lección que los enseña y, casi siempre, cómo se dicen en español.",
    versions:
      "El código de {count} de las {total} lecciones se probó con el CLI de Temporal {cli} (Server {server}) y el SDK de TypeScript {sdk}. Lo más reciente al {date}: Server {latestServer} y CLI {latestCli}, todavía sin probar aquí.",
    noScript:
      "La búsqueda necesita JavaScript. Sin él, encuentras todo desde esta página y el {path}.",
    closing: "Para aprender un tema desde el principio, sigue el {path}.",
  },

  glossary: {
    title: "Glosario",
    description:
      "{count} términos de Temporal, cada uno con la lección que lo enseña y su página oficial.",
    lead: "{count} términos de las lecciones, de {first} a {last}. El nombre queda en inglés, como en el código y la documentación. Debajo, cuando hace falta, cómo se dice en español; al final, la lección que lo enseña.",
    letters: "Letras",
    terms: "Términos",
    // The line under each name, then the line after its definition.
    spanish: "En español:",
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
    other: "¿Usas otra?",
    workerVersioning:
      "Con el CLI {cli}, {command} sigue funcionando, pero ya no se recomienda e imprime un aviso. Su reemplazo está en {versions}.",
  },

  versions: {
    title: "Versiones",
    description:
      "Con qué versiones se probaron las lecciones, cuáles hay hoy y qué todavía no es estable.",
    lead: "¿Un ejemplo de Perdura vale para tu versión? Con qué se probaron las lecciones, qué salió después y cómo ver lo que usas tú.",
    reviewed:
      "Revisado el {date}. Esta página no tiene fecha fija de revisión: para lo más reciente, mira las {notes}.",
    notes: "notas de versión",
    testedCode:
      "El código de {count} de las {total} lecciones se probó con el CLI de Temporal {cli} y el SDK de TypeScript {sdk}.",
    untested: "Las lecciones {list} no tienen código probado.",
    notYet:
      "Nada se probó todavía con Server {latestServer} ni con CLI {latestCli}, publicados el {date}.",
  },

  searchPage: {
    title: "Buscar",
    description: "Busca en la referencia, el glosario y las lecciones.",
    label: "Buscar en la referencia y las lecciones",
    submit: "Buscar",
    hint: "Busca en la referencia, el glosario y las lecciones. Prueba con {examples}.",
    // Three, so that every language has three.
    examples: ["heartbeat", "reintentos", "Schedule-To-Close"] as [string, string, string],
    or: "o",
    loading: "Buscando «{q}»…",
    results: "Resultados para «{q}»: {parts}.",
    part: "{n} en {group}",
    more: "Solo los {n} primeros. Agrega una palabra para acotar.",
    dropped: "Palabras que no están en el sitio y se dejaron fuera: {words}.",
    // Each word left out, between the quotes of the language.
    word: "«{word}»",
    groups: { reference: "Referencia", glossary: "Glosario", lesson: "Lecciones" },
    none: "No hay resultados para «{q}».",
    noneHelp:
      "Prueba con menos palabras o con el nombre en inglés: el sitio usa los términos de Temporal.",
    glossaryLink: "Ver el glosario",
    docs: "Buscar en la documentación de Temporal",
    unavailable: "La búsqueda no está disponible.",
    unavailableHelp: "No se pudo cargar el índice de búsqueda.",
    retry: "Reintentar",
    toReference: "Ir a la referencia",
    // Words that say nothing in a search, left out of it: Spanish, and English,
    // which readers mix with it. Each one is written as a key, without accents.
    stopWords:
      "a al algo ante antes cada como con cual cuales cuando cuanto cuantos de del desde diferencia diferencias donde durante e el en entre es esa ese eso esta este esto hace hacer hay la las le les lo los mas me mi muy no o para pero por porque que quien se si sin sirve sobre son su sus un una uno unos unas usa uso y ya about am an and are as at be been between but by can could did difference differences do does for from had has have how i if in into is it its my not of on or our should so than that the their them then there these they this to us versus vs was we what when where which who why will with would you your",
    noScript:
      "La búsqueda necesita JavaScript. Sin él, encuentras todo desde la {reference} y el {path}.",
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
      WorkflowExecutionTerminated: "La ejecución se terminó a la fuerza, desde afuera",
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
      ChildWorkflowExecutionTerminated: "El Child Workflow {name} se terminó a la fuerza",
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
    // Under a history without the Worker's turns.
    left: "Events WorkflowTask omitidos:\u00a0{count}",
  },
  simulator: {
    label: "Simulador",
    choose: "¿Cuándo muere el Worker?",
    chooseHint: "Si lo cambias, empieza otra reparación.",
    moments: {
      wait: "Durante la espera",
      quote: "Durante createQuote",
      reminder: "Durante remindCustomer",
    },
    untried: "Sin probar",
    results: {
      wait: "Nada se repitió",
      quote: "createQuote: 2 veces",
      reminder: "remindCustomer: 2 veces",
    },
    step: "Paso {step} de {total}",
    status: {
      ready: "Worker {worker}, esperando",
      running: "Worker {worker}, ejecutando",
      replay: "Worker {worker}, en replay",
      retry: "Worker {worker}, reintentando",
      saved: "Worker {worker}, esperando",
      down: "Sin Worker",
      idle: "Sin Worker",
      done: "Terminado",
    },
    // What each press causes. A hint says what the label cannot.
    actions: {
      begin: { label: "Iniciar la reparación", hint: "El servicio le dará el trabajo al Worker A." },
      kill: { label: "Matar el Worker A", hint: "Dejará de ejecutar el código y perderá su memoria." },
      finish: { label: "Dejar que {activity} termine", hint: "El Worker informará el resultado." },
      timer: {
        label: "Dejar pasar los 3\u00a0días",
        hint: "Los 3 días los cuenta el servicio, no el Worker.",
      },
      timeout: {
        label: "Dejar pasar los 10\u00a0segundos",
        hint: "{activity} tiene 10 segundos para responder. Ese plazo es su timeout.",
      },
      start: { label: "Iniciar el Worker B", hint: "Le pedirá al servicio el trabajo pendiente." },
      follow: {
        label: "Dejar que el código siga",
        saved: "Tomará del historial lo que ya está guardado.",
        fresh: "El paso siguiente no está en el historial: es trabajo nuevo.",
        end: "Ya no quedan pasos: la función termina.",
      },
      again: {
        wait: "Probar la caída durante la espera",
        quote: "Probar la caída durante createQuote",
        reminder: "Probar la caída durante remindCustomer",
        hint: "Es el mismo código, pero no siempre se repite lo mismo.",
      },
      explain: {
        label: "Leer la explicación",
        hint: "Compara los tres resultados: es el mismo código y cambia qué se repite.",
      },
    },
    back: "Ver el paso anterior",
    lost: "se perdió",
    from: "del Event {id}",
    marks: { now: "en curso", ran: "ejecutado", read: "leído del historial", died: "murió" },
    question: "Cuando arranque el Worker B, ¿{activity} se ejecutará otra vez?",
    yes: "Sí",
    no: "No",
    predicted: { yes: "Tu predicción: sí.", no: "Tu predicción: no." },
    right: "Acertaste.",
    wrong: "No fue así.",
    memory: "Memoria:",
    // One text per step of each recording.
    stories: {
      wait: [
        "Todavía no se ejecutó nada. El Worker A está encendido y el historial está vacío.",
        "El Worker A ejecuta createQuote. El resultado todavía no está guardado.",
        "El presupuesto quedó guardado y empezó la espera de 3 días.",
        "Mataste el Worker A durante la espera. El historial no cambió.",
        "Pasaron los 3 días y el Timer venció, sin ningún Worker encendido.",
        "El Worker B empieza desde la primera línea. No ejecuta createQuote: toma su resultado del Event 7.",
        "La espera tampoco se repite: el Event 12 dice que ya terminó.",
        "El Worker B ejecuta remindCustomer por primera vez.",
        "Terminó y nada se repitió: createQuote ya estaba guardado cuando murió el Worker.",
      ],
      quote: [
        "Todavía no se ejecutó nada. El Worker A está encendido y el historial está vacío.",
        "El Worker A ejecuta createQuote. El resultado todavía no está guardado.",
        "Mataste el Worker A mientras ejecutaba createQuote. El servicio solo ve que no responde.",
        "Pasaron 10 segundos sin respuesta. El servicio programó el intento 2 y espera un Worker.",
        "El Worker B ejecuta createQuote otra vez, porque el primer resultado nunca se guardó.",
        "El intento 2 terminó y el servicio guardó el resultado en el Event 7. Ya no puede perderse.",
        "El código empieza desde la primera línea. Ahora createQuote no se ejecuta: su resultado está en el Event 7.",
        "Empezó la espera de 3 días.",
        "Pasaron los 3 días. El Worker B ejecuta remindCustomer.",
        "Terminó, pero createQuote se ejecutó 2 veces. Por eso una Activity debe poder repetirse.",
      ],
      reminder: [
        "Todavía no se ejecutó nada. El Worker A está encendido y el historial está vacío.",
        "El Worker A ejecuta createQuote. El resultado todavía no está guardado.",
        "El presupuesto quedó guardado y empezó la espera de 3 días.",
        "Pasaron los 3 días. El Worker A ejecuta remindCustomer.",
        "Mataste el Worker A mientras ejecutaba remindCustomer. El servicio solo ve que no responde.",
        "Pasaron 10 segundos sin respuesta. El servicio programó el intento 2 y espera un Worker.",
        "El Worker B ejecuta remindCustomer otra vez, porque el primer resultado nunca se guardó.",
        "El intento 2 terminó y el servicio guardó el resultado en el Event 18. Ya no puede perderse.",
        "El código empieza desde la primera línea. No ejecuta createQuote: toma su resultado del Event 7.",
        "La espera tampoco se repite: el Event 12 dice que ya terminó.",
        "remindCustomer ya tiene resultado, en el Event 18. No queda nada por hacer.",
        "Terminó, pero remindCustomer se ejecutó 2 veces. Por eso una Activity debe poder repetirse.",
      ],
    },
    result: "Resultado:",
    retried: "Intento {attempt}.",
    failed: "El anterior falló:",
    historyTitle: "Historial, guardado por el servicio",
    columns: { id: "ID", event: "Qué pasó", state: "Estado" },
    states: {
      Started: "Iniciado",
      Scheduled: "Programado",
      Completed: "Completado",
      Fired: "Cumplido",
      Failed: "Falló",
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
    attempt: "{activity}, intento {attempt}",
    pending: { running: "En curso", lost: "Sin respuesta", waiting: "Espera un Worker", failing: "Volverá a fallar" },
    emptyHistory: "Vacío. Aquí aparecerá cada paso que el servicio guarde.",
    shown: "Se muestran {shown} de {total} Events.",
    showAll: "Mostrar todos",
    showMain: "Mostrar los principales",
    note: "Simulación guiada, con el tiempo comprimido. El historial se grabó en un servidor real.",
    transcript: "Leer la simulación como texto",
  },
  // What the second simulator says in its own words: the rest is the same.
  change: {
    choose: "¿Qué cambio publicas?",
    chooseHint: "Si lo cambias, empieza otra reparación.",
    moments: {
      reorder: "Avisar antes de esperar",
      "longer-wait": "Esperar 5 días, no 3",
      "new-step": "Agregar un paso al final",
    },
    results: {
      reorder: "Quedó atascada",
      "longer-wait": "Siguió, y esperó 3 días",
      "new-step": "Siguió, con el paso nuevo",
    },
    status: {
      ready: "Worker {worker}, esperando",
      deployed: "Worker {worker}, código nuevo",
      replay: "Worker {worker}, en replay",
      mismatch: "Worker {worker}, en replay",
      failed: "Worker {worker}, con error",
      running: "Worker {worker}, ejecutando",
      done: "Terminado",
    },
    actions: {
      ready: {
        label: "Publicar el cambio",
        hint: "El Worker A se detiene y arranca el Worker B, con el código nuevo.",
      },
      deployed: {
        label: "Dejar pasar los 3\u00a0días",
        hint: "El servicio le dará la reparación al Worker B.",
      },
      follow: {
        label: "Dejar que el código siga",
        compare: "Pedirá el paso siguiente, y se comparará con el historial.",
        fresh: "El paso siguiente no está en el historial: es trabajo nuevo.",
      },
      mismatch: {
        label: "Dejar que el Worker B lo informe",
        hint: "Un paso que no coincide no se puede saltar.",
      },
      failed: {
        label: "Volver al código anterior",
        hint: "Arranca el Worker C, con el código que esta reparación conoce.",
      },
      finish: { label: "Dejar que {activity} termine", hint: "El Worker informará el resultado." },
      again: {
        reorder: "Probar el cambio de orden",
        "longer-wait": "Probar una espera más larga",
        "new-step": "Probar un paso nuevo al final",
        hint: "Es la misma reparación abierta, con otro cambio.",
      },
      explain: {
        label: "Leer la explicación",
        hint: "Compara los tres resultados: solo un cambio dejó atascada la reparación.",
      },
    },
    marks: { now: "en curso", ran: "ejecutado", read: "coincide", died: "no coincide" },
    changed: "línea cambiada",
    question: "Cuando el Worker B retome esta reparación, ¿podrá seguir?",
    stories: {
      reorder: [
        "El presupuesto está guardado y la espera de 3 días está en curso. El Worker A la empezó.",
        "El Worker B tiene el código nuevo: avisa al cliente antes de esperar. Por ahora no hay ningún error.",
        "Pasaron los 3 días. El Worker B empieza desde la primera línea: createQuote coincide con el Event 5.",
        "El código pide remindCustomer, pero en ese lugar el historial tiene una espera: el Event 11.",
        "La reparación sigue abierta, pero atascada. El servicio lo intenta otra vez, y volverá a fallar.",
        "El Worker C tiene el código anterior. Empieza desde la primera línea y createQuote coincide.",
        "Ahora la espera también coincide. El Event 12 dice que ya terminó.",
        "El Worker C ejecuta remindCustomer por primera vez.",
        "Terminó, y el cliente recibió un solo aviso. El cambio de orden no sirve para las reparaciones abiertas.",
      ],
      "longer-wait": [
        "El presupuesto está guardado y la espera de 3 días está en curso. El Worker A la empezó.",
        "El Worker B tiene el código nuevo: espera 5 días en lugar de 3. Por ahora no hay ningún error.",
        "Pasaron los 3 días. El Worker B empieza desde la primera línea: createQuote coincide con el Event 5.",
        "El código pide una espera y el historial tiene una espera. Coincide, aunque la duración sea otra.",
        "El Worker B ejecuta remindCustomer por primera vez.",
        "Terminó, y esperó 3 días. Los 5 días valen para las reparaciones que empiecen desde ahora.",
      ],
      "new-step": [
        "El presupuesto está guardado y la espera de 3 días está en curso. El Worker A la empezó.",
        "El Worker B tiene el código nuevo: al final avisa al taller. Por ahora no hay ningún error.",
        "Pasaron los 3 días. El Worker B empieza desde la primera línea: createQuote coincide con el Event 5.",
        "La espera también coincide. El Event 12 dice que ya terminó.",
        "El Worker B ejecuta remindCustomer por primera vez.",
        "El Worker B ejecuta notifyShop, el paso nuevo.",
        "Terminó, con el paso nuevo. El historial todavía no había llegado a ese lugar.",
      ],
    },
  },
  // What the third simulator says in its own words: the rest is the same.
  lostAnswer: {
    choose: "¿Qué se pierde en la red?",
    chooseHint: "Si lo cambias, empieza otro cobro.",
    moments: {
      "lost-answer": "La respuesta del cobro",
      "lost-request": "La solicitud de cobro",
      "with-key": "La respuesta, con una clave",
    },
    results: {
      "lost-answer": "2 cobros",
      "lost-request": "1 cobro",
      "with-key": "1 cobro",
    },
    status: {
      ready: "Worker {worker}, esperando",
      running: "Worker {worker}, intento 1",
      cut: "Worker {worker}, con un error",
      retry: "Worker {worker}, intento 2",
      answered: "Worker {worker}, esperando",
      done: "Terminado",
    },
    actions: {
      ready: { label: "Iniciar el cobro", hint: "El servicio le dará chargeCard al Worker A." },
      running: {
        label: "Cortar la conexión",
        after: "Se cortará después de que el sistema de pagos cobre.",
        before: "Se cortará antes de que la solicitud llegue al sistema de pagos.",
      },
      cut: {
        label: "Dejar pasar los 5\u00a0segundos",
        hint: "Esta Retry Policy espera 5 segundos antes del intento 2. El servicio cuenta ese tiempo.",
      },
      retry: { label: "Dejar que chargeCard termine", hint: "Esta vez la conexión no se corta." },
      answered: {
        label: "Dejar que el código siga",
        hint: "El Workflow recibe el resultado de chargeCard y termina.",
      },
      again: {
        "lost-answer": "Probar perdiendo la respuesta",
        "lost-request": "Probar perdiendo la solicitud",
        "with-key": "Probar con una clave de idempotencia",
        hint: "El próximo cobro es igual: 85 USD por la reparación\u00a017.",
      },
      explain: {
        label: "Leer la explicación",
        hint: "Compara los tres resultados: el historial es el mismo, y los cobros no.",
      },
    },
    marks: { now: "en curso", ran: "ejecutado", read: "leído del historial", died: "falló" },
    column: "Intento {attempt}",
    attempts: "1 y 2: intentos",
    changed: "línea cambiada",
    question: "Temporal va a reintentar {activity}. Al terminar, ¿el cliente tendrá un solo cobro?",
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
      note: "De otra empresa, por la red. Temporal no lo guarda.",
      charges: "Cobros registrados",
      empty: "Ningún cobro todavía.",
      key: "clave",
      total: "Cobrado a la tarjeta: {total}\u00a0USD",
    },
    stories: {
      "lost-answer": [
        "Terminó la reparación 17. El Workflow va a cobrarle 85 USD al cliente con chargeCard.",
        "El Worker A ejecuta chargeCard: le envía la solicitud al sistema de pagos.",
        "El sistema de pagos cobró, pero su respuesta no llegó. El Worker solo ve un error: fetch failed.",
        "Pasaron los 5 segundos. El Worker A ejecuta chargeCard otra vez, con la misma solicitud.",
        "El sistema de pagos cobró otra vez, y esta respuesta llegó. El historial guarda charge-2.",
        "Terminó. El historial tiene un solo chargeCard completado, y el cliente tiene 2 cobros.",
      ],
      "lost-request": [
        "Terminó la reparación 17. El Workflow va a cobrarle 85 USD al cliente con chargeCard.",
        "El Worker A ejecuta chargeCard: le envía la solicitud al sistema de pagos.",
        "La conexión se cortó antes de que la solicitud llegara: no hubo cobro. El Worker ve fetch failed.",
        "Pasaron los 5 segundos. El Worker A ejecuta chargeCard otra vez, con la misma solicitud.",
        "Esta vez la solicitud llegó. El sistema de pagos cobró y el historial guarda charge-1.",
        "Terminó con un cobro. Para el Worker, esta falla fue igual a perder la respuesta.",
      ],
      "with-key": [
        "Ahora chargeCard envía una clave hecha con la reparación: repair-17-charge. No cambia entre intentos.",
        "El Worker A ejecuta chargeCard: envía la solicitud con la clave repair-17-charge.",
        "El sistema de pagos cobró y guardó la clave, pero su respuesta no llegó. El Worker ve fetch failed.",
        "Pasaron los 5 segundos. El Worker A ejecuta chargeCard otra vez, con la misma clave.",
        "El sistema de pagos reconoció la clave y respondió con charge-1, el cobro que ya tenía.",
        "Terminó con un cobro. Por la clave, el segundo intento no volvió a cobrar.",
      ],
    },
  },
  // Progress and the account. "Guardado en…" always says where progress is kept.
  progress: {
    browser: "Guardado en este navegador",
    account: "Guardado en tu cuenta",
    // Signed in, with a change the account has not saved yet.
    waiting: "Guardado en este navegador hasta poder guardarlo en tu cuenta",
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
    // level leaves. A no-break space keeps the name of a Worker whole.
    finished: "Con esta, las\u00a0{total}. Worker\u00a0B ya firmó tu diploma.",
    now: "Ahora podés",
    review: "Para seguir, revisá tu propio diseño en la {lesson}.",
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
    privacy: "Qué se guarda y cómo borrarlo: {privacy}.",
    privacyLink: "privacidad",
    noScript: "Tu cuenta necesita JavaScript.",
    loading: "Buscando tu cuenta…",
    // Google said no, or the person went back.
    failed: "No se pudo entrar con Google. Probá de nuevo.",
    unreachable: "No se pudo conectar con Google. Probá de nuevo en un momento.",
    unavailable: "No se pudo cargar tu cuenta. Tu progreso sigue guardado en este navegador.",
    retry: "Reintentar",
    // Read by screen readers only: the count below says it to the rest.
    progress: "Tu progreso",
    // {count} is the text of `count`, large.
    figure: "{count} lecciones completadas",
    count: "{done} de {total}",
    next: "Sigue la lección {number}, del nivel {level}.",
    none: "Todavía no completaste ninguna lección. Se marcan al final de cada repaso.",
    finished: "Completaste las {total} lecciones el {date}. Worker\u00a0B ya firmó tu diploma.",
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
    delete: "Borrar mi cuenta",
    deleteTitle: "Borrar tu cuenta",
    deleteLead: "Borra tu nombre, tu mail, tus sesiones y tu progreso. No se puede deshacer.",
    deleteWhat:
      "Se borran tu nombre, tu mail, la dirección de tu foto, tu identificador de Google, tus sesiones y tu progreso. No se puede deshacer.",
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
    kept: "Queda guardado solo en este navegador.",
    noName: "Falta tu nombre.",
    print: "Imprimir o guardar como PDF",
    printing:
      "Va en una hoja A4 horizontal. Si sale vertical o sin el azul, elegí “Horizontal” y activá “Gráficos de fondo” en el diálogo de impresión.",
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
    legal:
      "Sin validez legal ni académica: no es un título ni una certificación. Perdura es un proyecto independiente, no está afiliado a Temporal Technologies ni cuenta con su respaldo. Este diploma dice una sola cosa: que esta persona marcó como completadas las {total} lecciones.",
  },
  privacyLink: "Privacidad",
  privacyPage: {
    title: "Privacidad",
    description: "Qué guarda Perdura, dónde y para qué, y cómo borrarlo.",
    lead: "Perdura se lee entero sin cuenta. Si entrás con Google, guarda solo lo necesario para recordar qué lecciones completaste.",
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
      "tus sesiones: un código para cada una, cuándo empezó y cuándo vence",
      "las lecciones que completaste, con su fecha",
    ],
    cookies:
      "Una cookie mantiene tu sesión abierta: vence a los 7 días y se renueva mientras usás el sitio. Mientras entrás, otra cookie, cifrada, guarda por 10 minutos lo que hace falta para recibir la respuesta de Google.",
    photo: "La página de tu cuenta muestra tu foto: tu navegador se la pide directamente a Google.",
    purpose:
      "Todo sirve para que tu progreso te siga a otro dispositivo. Tu nombre, además, aparece ya escrito en tu diploma.",
    not: "Lo que no se guarda",
    notItems: [
      "tu dirección IP ni tu navegador",
      "los tokens de Google: el sitio nunca actúa en Google en tu nombre",
      "nada con fines publicitarios: el sitio no tiene anuncios ni herramientas de analítica",
    ],
    where: "Dónde",
    whereText: "En una base de datos Postgres de Neon, conectada al sitio desde Vercel, que lo publica.",
    delete: "Cómo borrarlo",
    deleteText:
      "En {account}, “Borrar mi cuenta” borra al momento tu usuario, tus sesiones, tu vínculo con Google y tu progreso. No se puede deshacer. Al cerrar sesión o borrar la cuenta, este navegador borra también su copia de tu progreso y el nombre de tu diploma. Sin cuenta, los borrás al borrar los datos del sitio en tu navegador.",
    accountLink: "tu cuenta",
    who: "Quién lo hace",
    whoText:
      "Perdura es un proyecto independiente y de código abierto: no es una empresa y no está afiliado a Temporal Technologies. Para cualquier pregunta sobre tus datos, abrí un issue en {repository}.",
    repository: "su repositorio de GitHub",
    reviewed: "Revisado el {date}.",
  },
};

export type Dictionary = typeof es;
