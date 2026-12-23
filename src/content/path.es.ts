import type { PathText } from "./lessons";

export const pathEs: PathText = {
  levels: {
    orient: { name: "Orientarse", outcome: "Decidís si un problema necesita Temporal." },
    build: { name: "Construir", outcome: "Ejecutás un Workflow y explicás qué hizo." },
    endure: { name: "Resistir", outcome: "Sobrevivís a las fallas sin duplicar efectos." },
    wait: { name: "Esperar", outcome: "Modelás flujos de días, con personas y mensajes." },
    change: { name: "Cambiar", outcome: "Modificás código con ejecuciones en curso." },
    operate: { name: "Operar", outcome: "Desplegás, monitoreás y recuperás en producción." },
    design: { name: "Diseñar", outcome: "Definís la arquitectura para varios equipos." },
  },
  lessons: {
    "half-finished-process": {
      title: "El flujo que queda a la mitad",
      summary: "Coordinar varios pasos obliga a guardar en qué punto quedó cada caso.",
      outcome: "reconocer qué se pierde cuando un flujo de varios pasos se corta.",
    },
    "durable-execution": {
      title: "Durable Execution en una pantalla",
      summary: "El código continúa porque su progreso quedó guardado fuera del proceso.",
      outcome: "explicar dónde vive el estado cuando un Worker muere y qué vuelve a ejecutarse.",
    },
    "who-does-what": {
      title: "Quién hace qué",
      summary: "El Client pide, el Temporal Service anota y reparte, el Worker ejecuta.",
      outcome: "ubicar dónde corre tu código y qué guarda el servicio.",
    },
    "when-not-to-use-temporal": {
      title: "Cuándo no usar Temporal",
      summary: "La herramienta depende de los pasos, la espera y el costo de perder el estado.",
      outcome: "elegir entre una función, una cola, un cron y un Workflow.",
    },
    "first-workflow": {
      title: "Tu primer Workflow",
      summary: "Un servidor local, un Worker y un Client alcanzan para empezar.",
      outcome: "ejecutar un Workflow en tu máquina.",
    },
    "workflows-and-activities": {
      title: "El Workflow decide, la Activity actúa",
      summary: "Separar la coordinación de los efectos define todo el diseño.",
      outcome: "decidir qué código va en un Workflow y cuál en una Activity.",
    },
    "read-an-event-history": {
      title: "Leer un Event History",
      summary: "Cada paso deja un rastro que permite explicar la ejecución.",
      outcome: "leer un historial y decir qué terminó y qué espera.",
    },
    "workflow-id": {
      title: "Workflow Id: el nombre de cada caso",
      summary: "Un Id de negocio evita dos ejecuciones abiertas del mismo caso.",
      outcome: "elegir un Workflow Id que evite duplicados.",
    },
    "replay-and-determinism": {
      title: "Replay y determinismo",
      summary: "El código debe pedir, en el mismo orden, los pasos que ya están en el historial.",
      outcome: "detectar un cambio que rompería una ejecución en curso.",
    },
    timeouts: {
      title: "Los timeouts responden preguntas distintas",
      summary: "Cada timeout limita una espera distinta.",
      outcome: "elegir el timeout que corresponde a cada falla.",
    },
    retries: {
      title: "Reintentar o rendirse",
      summary: "Lo transitorio se reintenta, lo permanente se corta.",
      outcome: "configurar reintentos sin insistir con errores que no tienen arreglo.",
    },
    idempotency: {
      title: "Idempotencia: el efecto que no se repite",
      summary: "Una Activity puede ejecutarse más de una vez aunque su efecto ya haya ocurrido.",
      outcome: "escribir Activities que se repiten sin duplicar su efecto.",
    },
    heartbeat: {
      title: "Heartbeat: trabajo largo con señales de vida",
      summary: "Con su timeout, un Heartbeat detecta caídas pronto; con un argumento, guarda el progreso.",
      outcome: "retomar una tarea larga desde donde quedó.",
    },
    saga: {
      title: "Saga: deshacer en orden",
      summary: "Cada paso anota cómo deshacerse antes de ejecutarse.",
      outcome: "deshacer un flujo que falló a la mitad.",
    },
    "durable-timers": {
      title: "Dormir tres días",
      summary: "Un Timer durable no ocupa un proceso mientras espera.",
      outcome: "reemplazar un cron y una columna de estado por una espera en el código.",
    },
    "signal-query-update": {
      title: "Signal, Query y Update",
      summary: "Se elige según si escribís, leés o necesitás una respuesta.",
      outcome: "comunicarte con un Workflow en curso.",
    },
    "cancel-or-terminate": {
      title: "Cancelar no es cerrar a la fuerza",
      summary: "Cancelar permite limpiar; Terminate cierra sin avisarle al código.",
      outcome: "detener una ejecución sin dejar efectos a medias.",
    },
    schedules: {
      title: "Schedules: un cron que se puede operar",
      summary: "La superposición y la recuperación son decisiones explícitas.",
      outcome: "programar trabajo recurrente y pausarlo sin sorpresas.",
    },
    "child-workflows": {
      title: "Paralelo primero, Child Workflow después",
      summary: "Un Child Workflow se justifica por límites, ciclo de vida u otro responsable.",
      outcome: "decidir si una parte merece su propio Workflow.",
    },
    "continue-as-new": {
      title: "Workflows sin final",
      summary: "Continue-As-New sigue con el mismo Id y un historial nuevo.",
      outcome: "sostener un Workflow que nunca termina.",
    },
    "test-days-in-seconds": {
      title: "Probar tres días en segundos",
      summary: "El ambiente de test puede saltar el tiempo.",
      outcome: "probar esperas largas sin esperar.",
    },
    "replay-in-ci": {
      title: "Replay en CI",
      summary: "Los historiales reales detectan cambios incompatibles antes de desplegar.",
      outcome: "frenar en CI un cambio que rompería ejecuciones en curso.",
    },
    patching: {
      title: "Patching: dos caminos en un código",
      summary: "Un patch separa las ejecuciones que ya pasaron por un lugar de las que no, y después se retira.",
      outcome: "cambiar un Workflow sin romper las ejecuciones abiertas.",
    },
    "worker-versioning": {
      title: "Worker Versioning",
      summary: "Cada ejecución puede quedar asociada a una versión del Worker.",
      outcome: "desplegar una versión nueva y dirigir a ella las ejecuciones.",
    },
    "recover-from-a-bad-deploy": {
      title: "Volver de un mal despliegue",
      summary: "Primero se frena el daño; después se elige volver atrás, corregir o hacer un Reset.",
      outcome: "recuperar ejecuciones después de un error en producción.",
    },
    "cloud-or-self-hosted": {
      title: "Cloud o self-hosted",
      summary: "La diferencia principal es qué parte opera tu equipo.",
      outcome: "comparar las dos opciones según lo que tu equipo puede operar.",
    },
    "production-workers": {
      title: "Workers listos para producción",
      summary: "Redundancia, cierre ordenado y separación por Task Queue.",
      outcome: "desplegar Workers sin cortar trabajo en curso.",
    },
    "first-five-alerts": {
      title: "Las primeras cinco alertas",
      summary: "Se empieza por lo que detiene ejecuciones.",
      outcome: "definir las primeras alertas de un sistema con Temporal.",
    },
    "find-and-follow": {
      title: "Encontrar y seguir una ejecución",
      summary: "Search Attributes, logs y trazas responden preguntas distintas.",
      outcome: "encontrar la ejecución de un cliente y seguir lo que pasó.",
    },
    bottlenecks: {
      title: "Dónde está el cuello de botella",
      summary: "Pollers, slots, máquina o proveedor: la demora está en el eslabón más angosto.",
      outcome: "saber si conviene sumar Workers o cambiar su configuración.",
    },
    "data-size-and-privacy": {
      title: "Datos: tamaño y privacidad",
      summary: "Lo que entra en el historial se guarda, pesa y puede leerse.",
      outcome: "decidir qué datos van al historial y cuáles se cifran.",
    },
    "namespaces-and-task-queues": {
      title: "Namespaces, Task Queues y responsables",
      summary: "El Namespace separa quién ve y toca las ejecuciones; la Task Queue, qué Workers las ejecutan.",
      outcome: "repartir Namespaces y Task Queues entre equipos.",
    },
    nexus: {
      title: "Nexus: contratos entre equipos",
      summary: "Un equipo ofrece operaciones sin exponer sus Workflows.",
      outcome: "conectar Workflows de equipos distintos.",
    },
    volume: {
      title: "Volumen sin saturar a nadie",
      summary: "Un límite protege al proveedor, Fairness a cada cliente y Priority a lo urgente.",
      outcome: "repartir la capacidad cuando la demanda supera lo disponible.",
    },
    "architecture-review": {
      title: "Revisar una arquitectura",
      summary: "Un diseño se defiende diciendo qué falla, cuánto cuesta y quién responde.",
      outcome: "revisar un diseño con Temporal y encontrar sus puntos débiles.",
    },
  },
};
