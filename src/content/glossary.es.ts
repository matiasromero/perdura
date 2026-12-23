import type { TermId } from "./glossary";

// `spanish`: words a Spanish-speaking developer may use or search for the term, when there are any. Backticks mark code.
export const glossaryEs: Record<TermId, { spanish: readonly string[]; definition: string }> = {
  "action": {
    spanish: ["acción"],
    definition:
      "La unidad que cobra Temporal Cloud: una operación facturable, como iniciar un Workflow o un Timer, programar o reintentar una Activity, una Signal, una Query o un Heartbeat que llega al servicio. Cuentan los pasos, no la espera. Cada Namespace empieza con 500 por segundo.",
  },
  "activity": {
    spanish: ["actividad"],
    definition:
      "Una función común que hace un trabajo hacia afuera: llama a otra API, escribe en una base de datos, envía un mensaje. Suele pedirla un Workflow y la ejecuta un Worker. El servicio guarda su resultado y, si falla, por defecto la reintenta entera.",
  },
  "attempt": {
    spanish: ["intento"],
    definition:
      "Una ejecución de una Activity en un Worker. Start-To-Close limita cada intento; si uno falla o vence, la Retry Policy puede programar otro. El número empieza en 1 (`activityInfo().attempt`), y un intento vencido puede seguir corriendo mientras empieza el siguiente.",
  },
  "auto-upgrade": {
    spanish: ["actualización automática"],
    definition:
      "Un comportamiento de Worker Versioning: una ejecución Auto-Upgrade pasa a la versión nueva (la Current Version, o la Ramping Version para su porcentaje) en su próxima tarea. El código nuevo hace replay de su historial. Los cambios en lugares por donde ya pasó siguen necesitando patching.",
  },
  "backfill": {
    spanish: [],
    definition:
      "Una operación sobre un Schedule: inicia ahora todo lo que le habría tocado iniciar en un rango de tiempo que indicás, por ejemplo mientras estuvo en pausa o antes de que existiera. Con BufferAll lo inicia de a uno; con AllowAll, todo a la vez. Con el CLI, si no ponés `--overlap-policy`, usa Skip y puede saltear inicios.",
  },
  "backoff": {
    spanish: ["espera entre reintentos"],
    definition:
      "Cómo crece la espera entre reintentos. Cada espera es `initialInterval` por `backoffCoefficient` elevado al número de reintentos, con tope en `maximumInterval`. Por defecto (1 s, 2 y 100 s), las esperas son 1, 2, 4, 8, 16, 32, 64 y después 100 s cada una.",
  },
  "build-id": {
    spanish: [],
    definition:
      "El nombre de un build del código de tu Worker (`buildId`). Con el nombre del Worker Deployment, identifica una versión en Worker Versioning. Usá el tag de imagen o el commit, nunca `latest`: dos builds con el mismo Build ID en un Worker Deployment son una versión.",
  },
  "cancel": {
    spanish: ["cancelar", "cancelación"],
    definition:
      "Pedirle a una Workflow Execution que se detenga. Tu código recibe la solicitud como un error en el `await` donde espera, y puede limpiar o compensar antes de cerrar. Necesita un Worker que ejecute el código: no sirve con una ejecución trabada.",
  },
  "child-workflow": {
    spanish: ["Workflow hijo"],
    definition:
      "Una Workflow Execution que otro Workflow, el padre, inicia en el mismo Namespace, con su propio Workflow Id y Event History. No es más rápido: conviene si una parte necesita su historial o su Id, debe seguir sin el padre o es de otro equipo.",
  },
  "client": {
    spanish: ["cliente"],
    definition:
      "El objeto del SDK que tu aplicación usa para hablar con el Temporal Service: inicia ejecuciones, espera su resultado, les envía Signals, Queries y Updates, y las lista. Solo necesita al servicio, no a un Worker: una vez pedida la ejecución, puede irse.",
  },
  "codec-server": {
    spanish: [],
    definition:
      "Un servidor HTTP tuyo que ejecuta tu Payload Codec, para que la Web UI y el CLI puedan decodificar los Payloads que muestran; el Temporal Service nunca recibe las claves de cifrado. Quien puede llamarlo puede descifrar: fuera de localhost, debe comprobar quién pide y, con `X-Namespace`, para qué Namespace.",
  },
  "compensation": {
    spanish: ["compensación", "compensar"],
    definition:
      "La acción contraria que deshace el efecto de un paso en otro sistema: liberar una reserva, cancelar la visita del técnico, devolver un cobro. Es otra Activity, no un rollback: deja su propio rastro, tiene que poder repetirse sin daño y no fallar si no encuentra nada que deshacer.",
  },
  "continue-as-new": {
    spanish: [],
    definition:
      "Cierra la ejecución actual y abre otra con el mismo Workflow Id, otro Run Id y un Event History nuevo, que recibe como argumento el estado que le pasás. Es un cierre normal, para Workflows largos o con un bucle (loop) sin fin, antes del límite del historial.",
  },
  "current-version": {
    spanish: [],
    definition:
      "La versión de un Worker Deployment que recibe las ejecuciones nuevas y las Auto-Upgrade, salvo el porcentaje de la Ramping Version. La elegís con el CLI, y volver atrás es elegir otra; sin ella, esas ejecuciones van a Workers sin versión.",
  },
  "default-retry-policy": {
    spanish: ["política de reintentos por defecto"],
    definition:
      "La Retry Policy de una Activity si el código no pone ninguna: 1 s antes del primer reintento, cada espera el doble, hasta 100 veces la primera (100 s). No tiene límite de intentos ni errores no reintentables. Una política parcial completa así lo que omite.",
  },
  "determinism": {
    spanish: ["determinismo", "determinista"],
    definition:
      "Un Workflow es determinista si, con los mismos datos, pide los mismos pasos en el mismo orden; el replay lo necesita. Podés cambiar los datos u opciones de un paso, pero, sin versionado, no agregar, quitar ni reordenar pasos que las ejecuciones abiertas ya pasaron.",
  },
  "development-server": {
    spanish: ["servidor de desarrollo", "servidor local"],
    definition:
      "Un Temporal Service local para desarrollar, que el CLI inicia con `temporal server start-dev`: un solo programa con el servicio y la Web UI, en `localhost:7233` y `http://localhost:8233`. Guarda todo en memoria salvo que uses `--db-filename`. No es para producción.",
  },
  "durable-execution": {
    spanish: ["ejecución durable"],
    definition:
      "Que un flujo siga donde quedó después de una caída. Temporal anota cada paso en el Event History, fuera del proceso que ejecuta tu código. Si el Worker muere, otro hace replay de ese historial y continúa; los pasos con resultado guardado no se repiten.",
  },
  "event": {
    spanish: ["evento"],
    definition:
      "Un hecho que el Temporal Service anota en el Event History de una ejecución, como una Activity pedida o un Timer que se disparó. Cada Event tiene número (su posición, desde 1), hora y un tipo cuyo nombre suele decir si abre o cierra un paso.",
  },
  "event-history": {
    spanish: ["historial", "historial de eventos"],
    definition:
      "La lista de Events de una ejecución, que guarda el Temporal Service. Los nuevos se agregan al final; los anteriores no cambian nunca. Un Worker la recorre en el replay para retomar el Workflow; vos la leés para saber qué pasó.",
  },
  "event-history-limit": {
    spanish: ["límite del historial"],
    definition:
      "El tamaño máximo de un Event History: 51.200 Events o 50 MB. El servicio escribe un warning en su log desde los 10.240 Events o 10 MB y, pasado el límite, cierra la ejecución a la fuerza. Un Workflow que nunca termina usa Continue-As-New para pasar a un historial nuevo.",
  },
  "execution-status": {
    spanish: ["estado de la ejecución"],
    definition:
      "El estado de una Workflow Execution. Abierta: Running (y Paused, en Pre-release). Cerrada: Completed, Failed, Canceled, Terminated, TimedOut o ContinuedAsNew. Se filtra con el Search Attribute `ExecutionStatus`. Con una cancelación, tu código decide si cierra como Canceled o como Completed, salvo en Java.",
  },
  "fairness": {
    spanish: [],
    definition:
      "Una forma de compartir una Task Queue: cada tarea lleva una clave de Fairness (`fairnessKey`), como el cliente, y la cola alterna entre esas claves según su `fairnessWeight` (1 por defecto). Está desactivada hasta que la activás, y Temporal Cloud la cobra aparte.",
  },
  "heartbeat": {
    spanish: ["señal de vida", "latido", "aviso"],
    definition:
      "Una señal de vida que la Activity envía al Temporal Service mientras trabaja. Dice que el Worker sigue vivo, algo que el servicio vigila solo con un Heartbeat Timeout, y puede llevar detalles, como el último bloque hecho, que el intento siguiente lee para retomar.",
  },
  "heartbeat-timeout": {
    spanish: ["plazo del Heartbeat"],
    definition:
      "Lo máximo que el Temporal Service espera entre dos Heartbeats de una Activity. Cada Heartbeat que llega reinicia el plazo; si vence, el intento falla y la Retry Policy decide. Si falta, está desactivado, y un Worker muerto solo se nota al vencer Start-To-Close.",
  },
  "high-availability": {
    spanish: ["alta disponibilidad"],
    definition:
      "Funciones de Temporal Cloud que suman una réplica a un Namespace: en otra región, en otra nube o, en Public Preview, en la misma región. Con la réplica en otra región o nube, el Namespace sigue andando si se cae una región entera. Una réplica está activa y la otra recibe los cambios; en un failover, Temporal Cloud pasa a usar la otra. El uso del Namespace cuesta el doble.",
  },
  "history-shard": {
    spanish: [],
    definition:
      "Una de las partes en que un Temporal Service reparte las ejecuciones. Cada una va a un shard según su Namespace y su Workflow Id, y un shard hace una sola operación de base de datos a la vez. La cantidad (`numHistoryShards`) se fija en el primer arranque y no se puede cambiar después. La documentación recomienda empezar con 512.",
  },
  "idempotency": {
    spanish: ["idempotencia", "idempotente"],
    definition:
      "Que repetir una operación tenga el mismo efecto que hacerla una vez. Temporal guarda un solo resultado por Activity, pero su código puede ejecutarse otra vez después del efecto, por ejemplo si el Worker se cae antes de informar. Por eso las Activities deben ser idempotentes.",
  },
  "idempotency-key": {
    spanish: ["clave de idempotencia"],
    definition:
      "Un identificador que cada intento envía igual al sistema que recibe la solicitud, para que detecte el duplicado y no repita el efecto. Lo aplica ese sistema. Sale de algo estable, como un dato del negocio o el Run Id más el Activity Id.",
  },
  "list-filter": {
    spanish: ["filtro", "consulta"],
    definition:
      "La condición tipo SQL sobre Search Attributes, como `WorkflowType = 'repairWorkflow' AND ExecutionStatus = 'Running'`, que devuelve las ejecuciones de un Namespace que la cumplen. El CLI la recibe con `--query` para listarlas, contarlas o cancelar, cerrar a la fuerza, resetear o borrar muchas a la vez.",
  },
  "namespace": {
    spanish: ["espacio de nombres"],
    definition:
      "Una unidad de aislamiento en el Temporal Service: cada Namespace tiene sus ejecuciones, Task Queues, Workflow Ids y Retention Period, y los permisos se dan por Namespace. Si no elegís uno, se usa `default`.",
  },
  "nexus": {
    spanish: [],
    definition:
      "Una función de Temporal para llamar operaciones de otro equipo por un Nexus Endpoint, con un contrato de nombre, entrada y salida, sin saber qué Workflow ni qué Task Queue las atiende. Funciona entre Namespaces. Las atiende un handler en el Worker de ese equipo.",
  },
  "nexus-endpoint": {
    spanish: [],
    definition:
      "Un proxy inverso, a cargo del Temporal Service, que lleva cada llamada de Nexus a un Namespace y una Task Queue de destino, donde el Worker del otro equipo pide trabajo. Quien llama solo conoce su nombre, así que ese equipo puede cambiar lo que hay detrás.",
  },
  "non-retryable-error": {
    spanish: ["error no reintentable", "falla permanente", "fallo permanente"],
    definition:
      "Un error que corta los reintentos de inmediato. La Activity lo marca con `ApplicationFailure.nonRetryable`, o quien la llama pone su `type` en `nonRetryableErrorTypes`. Usalo solo para lo que esperar no arregla; si lo atrapás y lanzás otro `Error`, la marca se pierde.",
  },
  "nondeterminism-error": {
    spanish: ["error de no determinismo"],
    definition:
      "El error que informa un Worker cuando, en el replay, el código pide un paso distinto del que hay en ese lugar del Event History. La Workflow Task falla y, por defecto, se reintenta: la ejecución sigue abierta, trabada hasta que corra código compatible.",
  },
  "overlap-policy": {
    spanish: ["política de superposición", "solapamiento"],
    definition:
      "La regla de un Schedule para cuando toca iniciar y la ejecución anterior sigue abierta. Skip (por defecto) descarta el inicio; BufferOne, BufferAll, CancelOther, TerminateOther y AllowAll esperan, cancelan, cierran a la fuerza o inician igual. También rige qué se recupera después de una caída.",
  },
  "parent-close-policy": {
    spanish: ["política de cierre del padre"],
    definition:
      "Lo que el Temporal Service le hace a un Child Workflow cuando su padre se cierra: `TERMINATE` (por defecto) lo cierra a la fuerza, `REQUEST_CANCEL` le pide cancelarse y `ABANDON` lo deja seguir. Cada hijo tiene la suya. No cubre a un hijo que todavía no empezó.",
  },
  "patching": {
    spanish: ["parche"],
    definition:
      "Una forma de cambiar el código de un Workflow con ejecuciones abiertas: `if (patched('id'))` deja el camino viejo junto al nuevo, y una marca en el Event History guarda cuál tomó cada ejecución. El camino viejo se borra después, en dos despliegues más.",
  },
  "payload": {
    spanish: ["carga útil"],
    definition:
      "La unidad de datos de aplicación en Temporal: un valor (argumento o resultado de un Workflow, Activity, Signal, Update o Query) en bytes, con metadata sobre su codificación. Es lo que transforma un Payload Codec y lo que mide el límite de tamaño.",
  },
  "payload-codec": {
    spanish: ["códec", "cifrado"],
    definition:
      "Código tuyo que transforma los Payloads hacia y desde el Temporal Service (`encode` y `decode`), normalmente para cifrarlos o comprimirlos. Va en el Client y en el Worker: cada proceso codifica solo lo que envía. Con cifrado, el servicio guarda bytes que no puede leer.",
  },
  "payload-converter": {
    spanish: [],
    definition:
      "La parte del SDK que convierte cada valor, como un argumento o un resultado, en un Payload y de vuelta. Por defecto usa JSON para casi todo; uno propio sirve para tipos que JSON no lleva, como `BigInt`. Corre dentro del sandbox del Workflow, así que no puede llamar a otros servicios: el cifrado va después, en un Payload Codec.",
  },
  "payload-size-limit": {
    spanish: ["límite de tamaño", "tamaño máximo"],
    definition:
      "El tope de los datos. Por defecto, 2 MB para los Payloads de una solicitud (los argumentos de un inicio juntos, o el resultado de una Activity) y 4 MB por mensaje gRPC, como la respuesta de una Workflow Task. Se mide después del codec.",
  },
  "pinned": {
    spanish: ["fijada"],
    definition:
      "Un comportamiento de Worker Versioning: una ejecución Pinned corre hasta el final en la versión donde empezó, así que un despliegue nuevo no puede romper su replay. Esa versión necesita Workers hasta que terminen sus Pinned. Solo cambia si vos la movés (`temporal workflow update-options`).",
  },
  "poller": {
    spanish: [],
    definition:
      "La parte de un Worker que le pide tareas a una Task Queue, con una solicitud que queda esperando (long poll); cuando recibe una, se la pasa a un slot libre. Más pollers no dan más capacidad: sin un slot libre, el Worker no pide tareas. Con Poller Autoscaling, el Worker ajusta cuántos tiene: por defecto, entre 1 y 100 por tipo de tarea.",
  },
  "polling": {
    spanish: ["sondeo"],
    definition:
      "La forma en que un Worker recibe trabajo: se conecta al Temporal Service, pregunta por tareas en una Task Queue y recibe una cuando la hay. Por eso el Worker no abre puertos y solo pide trabajo cuando tiene capacidad.",
  },
  "priority": {
    spanish: ["prioridad"],
    definition:
      "Un número de 1 a 5 (`priorityKey`) que ordena las tareas de una Task Queue: el 1 sale primero, una tarea sin `priorityKey` tiene 3, y una Activity hereda el de su Workflow. El orden es estricto dentro de cada partición de la cola; entre particiones, solo aproximado.",
  },
  "query": {
    spanish: ["consulta"],
    definition:
      "Un mensaje para leer el estado de una Workflow Execution sin cambiarlo. Lo responde un Worker con el estado que tiene en memoria; no escribe nada en el Event History y su handler no puede esperar. Sirve también con ejecuciones cerradas, salvo las que se cerraron a la fuerza (Terminate).",
  },
  "ramping-version": {
    spanish: [],
    definition:
      "Una versión opcional de un Worker Deployment que recibe un porcentaje de las ejecuciones nuevas y las Auto-Upgrade, elegidas por su Workflow Id; el resto va a la Current Version. Un porcentaje bajo acota un error; si sus Workers se caen, también pueden esperar tareas de la Current Version.",
  },
  "replay": {
    spanish: ["reproducción"],
    definition:
      "Cómo un Worker reconstruye el estado de un Workflow: ejecuta su código desde la primera línea y, para cada paso que ya está en el Event History, toma el resultado guardado sin repetirlo. Cada paso que pide el código se compara con el historial.",
  },
  "reset": {
    spanish: ["resetear", "reiniciar"],
    definition:
      "Cierra a la fuerza la Workflow Execution, si sigue abierta, y crea otra con el mismo Workflow Id que copia el Event History hasta un turno del Worker que elegís. Desde ahí el código se ejecuta otra vez: repite lo que seguía y no deshace nada afuera.",
  },
  "retention-period": {
    spanish: ["período de retención", "retención"],
    definition:
      "Cuánto tiempo guarda el Temporal Service una ejecución cerrada y su Event History antes de borrarlos. Se configura por Namespace: de 1 a 90 días en Temporal Cloud, 24 horas en el servidor de desarrollo. Lo que necesites por más tiempo, guardalo en otro lugar.",
  },
  "retry": {
    spanish: ["reintento", "reintentar"],
    definition:
      "Volver a ejecutar una Activity cuando un intento falla o vence. El Temporal Service programa cada intento nuevo según la Retry Policy, y el intento ejecuta la Activity entera desde su primera línea. Las Activities se reintentan por defecto; las ejecuciones de Workflow, no.",
  },
  "retry-policy": {
    spanish: ["política de reintentos"],
    definition:
      "Los ajustes que deciden cuándo se reintenta una Activity que falló: `initialInterval`, `backoffCoefficient`, `maximumInterval`, `maximumAttempts` y `nonRetryableErrorTypes`. El Temporal Service la guarda, cuenta los intentos y espera, así que el conteo sobrevive a la caída de un Worker. Los Workflows no tienen ninguna por defecto.",
  },
  "run-id": {
    spanish: ["identificador de ejecución"],
    definition:
      "El identificador único que el servicio genera para cada ejecución. Un mismo Workflow Id puede tener varias ejecuciones en el tiempo (por Continue-As-New, Reset o reintentos), cada una con su Run Id. Guardá el Workflow Id: con él llegás a la última.",
  },
  "saga": {
    spanish: ["patrón saga"],
    definition:
      "Un patrón para pasos en varios sistemas sin una transacción común. Cada paso con efecto anota su compensación antes de actuar y, si algo falla, el Workflow ejecuta las compensaciones en orden inverso y vuelve a lanzar el error. Da consistencia eventual, no atomicidad.",
  },
  "schedule": {
    spanish: ["programación", "tarea programada"],
    definition:
      "Un objeto del Temporal Service, con su propio Id, que inicia Workflow Executions. Guarda cuándo iniciar, qué hacer si la anterior sigue abierta y qué recuperar después de una caída. Se pausa, se dispara a mano o se le hace un backfill sin tocar el código.",
  },
  "schedule-to-close-timeout": {
    spanish: ["plazo total"],
    definition:
      "Lo máximo que puede durar toda la ejecución de una Activity, con todos sus intentos y las esperas entre ellos. Al vencer, la Activity termina por timeout y no hay más intentos. Por defecto no hay límite: una Activity que falla puede reintentarse sin fin.",
  },
  "schedule-to-start-timeout": {
    spanish: ["espera en la cola"],
    definition:
      "Lo máximo que una Activity Task puede esperar en la Task Queue a un Worker, contado en cada intento. Al vencer, la Activity termina por timeout y no se reintenta. Pocas veces conviene ponerlo: suele ser mejor vigilar esa espera con una métrica.",
  },
  "search-attribute": {
    spanish: ["atributo de búsqueda"],
    definition:
      "Un campo con nombre y tipo que el Temporal Service indexa por cada ejecución, para encontrarlas con un List Filter. Los propios deben existir antes; el Client los pone al iniciar y el Workflow puede cambiarlos. Se guardan sin cifrar: no pongas datos personales.",
  },
  "self-hosted": {
    spanish: ["autoalojado", "servidor propio"],
    definition:
      "Forma de usar Temporal en la que tu equipo opera el Temporal Service y su base de datos (PostgreSQL, MySQL o Cassandra; SQLite solo para desarrollo). Lo despliega, le hace backup, lo actualiza y lo protege. Es open source. La alternativa es Temporal Cloud.",
  },
  "signal": {
    spanish: ["señal"],
    definition:
      "Un mensaje asíncrono que escribe en una Workflow Execution abierta. Quien lo envía no espera respuesta: la llamada termina cuando el Temporal Service lo guarda en el Event History, aunque no haya Worker. A una ejecución cerrada, falla.",
  },
  "signal-with-start": {
    spanish: [],
    definition:
      "Una llamada del Client (`signalWithStart`) que envía una Signal a la ejecución en curso con el Workflow Id que indicás o, si no hay ninguna, inicia una y le envía la Signal. Es atómica, a diferencia de Update-With-Start.",
  },
  "slot": {
    spanish: [],
    definition:
      "Una unidad de capacidad de un Worker: cada tarea que ejecuta ocupa un slot hasta terminar, y el Worker pide tareas solo si tiene uno libre. El SDK de TypeScript 1.28 trae por defecto 40 slots para Workflow Tasks y 100 para Activities.",
  },
  "standalone-activity": {
    spanish: ["actividad independiente"],
    definition:
      "Una Activity que un Client inicia directamente, sin Workflow: se encola, la ejecuta un Worker, se reintenta y se la busca por su Activity Id. Sirve para un solo paso en segundo plano, ahora o más tarde. Cada reintento empieza desde el principio.",
  },
  "start-to-close-timeout": {
    spanish: ["plazo del intento"],
    definition:
      "Lo máximo que puede durar un intento de una Activity; con él, el servicio nota un Worker caído. Al vencer, el intento falla y puede reintentarse, pero su código sigue. Si no lo ponés, toma el valor de Schedule-To-Close; uno de los dos es obligatorio.",
  },
  "task-queue": {
    spanish: ["cola", "cola de tareas"],
    definition:
      "La cola del Temporal Service donde las tareas esperan a un Worker. El Client la nombra al iniciar una ejecución y el Worker al arrancar. Se crea sola cuando alguien la nombra: si los nombres no coinciden, no hay error, solo espera.",
  },
  "temporal": {
    spanish: [],
    definition:
      "Plataforma que anota en qué punto va cada flujo de tu aplicación, para que siga después de una caída. Tiene dos partes: el Temporal Service, que anota y reparte el trabajo, y tus Workers, que ejecutan tu código.",
  },
  "temporal-cli": {
    spanish: ["CLI de Temporal", "línea de comandos"],
    definition:
      "La herramienta de línea de comandos de Temporal, el programa `temporal`. Sirve para iniciar ejecuciones, ver su estado y su historial (`temporal workflow describe`, `temporal workflow show`) y administrar el servicio. Trae también un servidor de desarrollo, `temporal server start-dev`.",
  },
  "temporal-cloud": {
    spanish: [],
    definition:
      "El Temporal Service operado por Temporal en la nube: la empresa se ocupa de la base de datos, los upgrades, la replicación y la disponibilidad, y cobra por Actions y almacenamiento. Tus Workers siguen en tus máquinas y ejecutan tu código.",
  },
  "temporal-sdk": {
    spanish: ["SDK de Temporal"],
    definition:
      "La biblioteca open source que agregás a tu aplicación para usar Temporal en tu lenguaje. Con ella escribís Workflows y Activities, creás el Client e iniciás Workers. En TypeScript son los paquetes `@temporalio/*`, que se publican con la misma versión.",
  },
  "temporal-service": {
    spanish: ["servicio", "servidor"],
    definition:
      "La parte de Temporal que guarda el Event History de cada ejecución, cuenta el tiempo y deja las tareas en las Task Queues. Es el Temporal Server más su base de datos. No tiene ni ejecuta tu código: eso lo hacen tus Workers.",
  },
  "terminate": {
    spanish: ["cerrar a la fuerza", "terminar", "terminación"],
    definition:
      "Cerrar una Workflow Execution de inmediato desde afuera. El servicio escribe el último Event, `WorkflowExecutionTerminated`, con el motivo; tu código no se entera y no limpia nada, así que lo reservado sigue reservado. Es el recurso para lo que no puede atender una cancelación.",
  },
  "timeout": {
    spanish: ["plazo", "tiempo límite"],
    definition:
      "Un límite a cuánto espera el Temporal Service por algo, porque no ve tu proceso. Una Activity tiene cuatro (Schedule-To-Start, Start-To-Close, Schedule-To-Close y Heartbeat) y un Workflow, tres. Un timeout no detiene el código que corre: un intento vencido puede seguir.",
  },
  "timer": {
    spanish: ["temporizador", "espera"],
    definition:
      "Una espera durable que el Workflow le pide al Temporal Service, por ejemplo con `sleep`. El servicio guarda cuándo se dispara y, a esa hora, el Workflow sigue con cualquier Worker; mientras tanto, ningún proceso tuyo espera. La duración es un mínimo.",
  },
  "update": {
    spanish: ["actualización"],
    definition:
      "Un mensaje síncrono para cambiar algo en una Workflow Execution y saber cómo salió: quien lo envía puede esperar a que un Worker ejecute el handler y recibir su resultado o su error. Un validador puede rechazarlo antes de que entre al Event History.",
  },
  "update-with-start": {
    spanish: [],
    definition:
      "Una llamada que envía un Update y, si hace falta, inicia la Workflow Execution, en un solo viaje. Exige una Workflow Id Conflict Policy. A diferencia de Signal-With-Start, no es atómica: si no hay Worker, la ejecución empieza igual y el Update puede no llegar.",
  },
  "web-ui": {
    spanish: ["interfaz web"],
    definition:
      "La página web de Temporal para ver tus ejecuciones: su estado, su Event History, las Activities pendientes y en qué línea espera el código (Call Stack). Desde ahí también podés cancelar, cerrar a la fuerza o hacer un Reset. Viene con el CLI y con Temporal Cloud.",
  },
  "worker": {
    spanish: [],
    definition:
      "Un programa tuyo que queda corriendo, tiene tu código y ejecuta tus Workflows y Activities. Pregunta por tareas en una Task Queue, las ejecuta y devuelve el resultado al servicio. Puede morir en cualquier momento: otro Worker de la misma cola puede seguir.",
  },
  "worker-deployment": {
    spanish: [],
    definition:
      "El grupo de versiones de los Workers de un servicio, con un nombre, `deploymentName`: cada versión es ese nombre más un Build ID. Elegís su Current Version y, si querés, una Ramping Version; los Build ID sets de tutoriales viejos son otro sistema.",
  },
  "worker-versioning": {
    spanish: ["versionado de Workers"],
    definition:
      "Una forma de desplegar cambios de Workflow: cada Worker declara su versión (nombre del Worker Deployment y Build ID) y el Temporal Service decide qué versión atiende cada ejecución. Las Pinned terminan en la versión donde empezaron. La documentación lo recomienda por defecto antes que patching.",
  },
  "workflow": {
    spanish: ["flujo de trabajo"],
    definition:
      "El código que decide los pasos de un flujo y su orden: qué sigue, si vale la pena, cuánto esperar. Corre aislado y debe dar los mismos pasos en cada replay; lo que toca el mundo exterior se lo pide a una Activity.",
  },
  "workflow-execution": {
    spanish: ["ejecución"],
    definition:
      "Una ejecución concreta de un Workflow, con sus argumentos, su Workflow Id, su Run Id y su propio Event History. Queda abierta mientras avanza o espera, aunque sean años, y se cierra con un Event final, como `WorkflowExecutionCompleted` o `WorkflowExecutionFailed`.",
  },
  "workflow-execution-timeout": {
    spanish: ["timeout de la ejecución", "plazo de la ejecución"],
    definition:
      "Un límite a cuánto puede seguir abierta una ejecución de Workflow, contando reintentos y Continue-As-New. Por defecto no hay ninguno. Al vencer, el servicio cierra la ejecución como TimedOut sin ejecutar más código tuyo; para un plazo del negocio, usá un Timer.",
  },
  "workflow-id": {
    spanish: ["identificador del Workflow"],
    definition:
      "El nombre que le das a una ejecución al iniciarla, normalmente armado con un dato de tu negocio, como `repair-17`. En un Namespace solo puede haber una ejecución abierta con cada Workflow Id; por defecto, un segundo inicio con el mismo Id falla.",
  },
  "workflow-id-conflict-policy": {
    spanish: ["política de conflicto"],
    definition:
      "Una opción de inicio (`workflowIdConflictPolicy`) que decide qué pasa cuando un inicio usa el Workflow Id de una ejecución que sigue abierta. `FAIL` (por defecto) devuelve un error, `USE_EXISTING` devuelve la abierta y `TERMINATE_EXISTING` la cierra a la fuerza e inicia otra.",
  },
  "workflow-id-reuse-policy": {
    spanish: ["política de reutilización"],
    definition:
      "Una opción de inicio (`workflowIdReusePolicy`) que decide si una ejecución nueva puede usar un Workflow Id cuya ejecución anterior ya cerró. `ALLOW_DUPLICATE` es el valor por defecto; los otros son `ALLOW_DUPLICATE_FAILED_ONLY` y `REJECT_DUPLICATE`. Solo ve las cerradas que el Namespace todavía guarda.",
  },
  "workflow-task": {
    spanish: ["turno del Worker"],
    definition:
      "Un turno en que un Worker ejecuta el código del Workflow hasta su próxima espera y le dice al servicio qué sigue. Deja Events `WorkflowTask...` en el historial. Si falla, el servicio la reintenta y la ejecución queda abierta, sin avanzar.",
  },
};
