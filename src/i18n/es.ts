export const es = {
  languageName: "Español",
  languageNav: "Idioma",
  title: "Perdura: aprende Temporal de cero a producción",
  description:
    "Sitio independiente para aprender Temporal.io en español e inglés, con ejemplos en TypeScript que puedes romper.",
  headline: ["El proceso muere.", "El trabajo sigue."],
  lead: "Aprende Temporal de cero a producción, con ejemplos que puedes romper.",
  status: "El sitio está en construcción.",
  followProgress: "Ver el avance en GitHub",
  workerCaption: "Código que ejecuta el Worker. Si el proceso muere, su memoria se pierde.",
  workerRunning: "Esperando 3 días",
  historyTitle: "Historial, guardado por el servicio",
  historyNote:
    "Ejemplo ilustrativo. Se omiten los Events intermedios, por eso los números saltan.",
  columns: { id: "ID", event: "Qué pasó", state: "Estado" },
  states: { started: "Iniciado", scheduled: "Programado", completed: "Completado" },
  events: {
    workflowStarted: "Empezó la reparación",
    quoteScheduled: "Se pidió el presupuesto",
    quoteCompleted: "El presupuesto quedó listo",
    timerStarted: "Empezó la espera de 3 días",
  },
  version: "Versión",
  disclaimer:
    "Proyecto independiente. No está afiliado a Temporal Technologies ni cuenta con su respaldo.",
};

export type Dictionary = typeof es;
