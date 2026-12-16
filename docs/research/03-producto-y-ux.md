# Producto y UX: sitio para aprender Temporal

Fecha: 2026-12-16. Insumo para el PRD. No cubre color ni tipografía, que define otro documento.

Las marcas **[sin verificar]** señalan datos que no pude confirmar en una fuente. Las metas numéricas sin fuente son hipótesis de producto.

## 0. Decisiones fijas y tesis

El dueño ya decidió:

1. Español e inglés desde el lanzamiento, con los términos de Temporal en inglés en ambos idiomas.
2. Ejemplos solo en TypeScript.
3. Audiencia: devs backend que no conocen Temporal, pero ya trabajan con APIs, colas o cron.
4. Se muestra el camino completo, con 8 a 12 lecciones terminadas y el resto marcado como próximo.

**Tesis.** Un dev backend entiende Temporal cuando ve que un Worker muere, otro vuelve a ejecutar el código desde la primera línea y la tarjeta no se cobra de nuevo. El sitio muestra eso en la portada y construye el resto del camino encima.

**Qué existe ya.** Temporal tiene buen material y conviene enlazarlo en vez de copiarlo:

| Recurso oficial | Qué ofrece | Qué deja libre |
|---|---|---|
| [See Temporal in Action](https://learn.temporal.io/see-temporal-in-action/) | Laboratorio de unos 30 minutos, sin registro, embebido desde Instruqt. Se apagan partes de una app de delivery y se la ve recuperarse | Es largo, depende de un servicio externo y la propia página avisa que algunas redes lo bloquean |
| [Demos de la documentación](https://docs.temporal.io/demos/llms.txt) | Cuatro: retries y timeouts de Activities, prioridad y fairness, Standalone Activities, ajuste de Workers | Ninguna trata el replay, según su índice |
| [Cursos](https://learn.temporal.io/courses/) | Temporal 101, 102, manejo de errores, versionado y otros, por lenguaje | La versión TypeScript de 101 [pide registro](https://temporal.io/blog/temporal-101-learn-temporal-with-typescript) |

No encontré una herramienta que muestre código, Event History y Worker sincronizados durante un replay. Tampoco encontré contenido en español en la portada de learn.temporal.io. Esos son los dos espacios que ocupa este sitio.

## 1. Qué enseña bien en otros sitios

| Mecanismo | Dónde se ve | Cómo se aplica acá |
|---|---|---|
| Demo justo después del párrafo que la introduce, con un solo control relevante | [ciechanow.ski](https://ciechanow.ski/mechanical-watch/) | Cada interactivo responde una sola pregunta |
| El mismo nombre y la misma marca para cada pieza, en el texto y en la demo | ciechanow.ski | Worker, Event History y Activity se ven igual en todo el sitio |
| Construcción por capas: se agrega una pieza por vez | ciechanow.ski | El mismo Workflow de pedidos crece a lo largo del camino |
| Avance por cuadros con un botón para continuar | [The Secret Lives of Data: Raft](https://thesecretlivesofdata.com/raft/) | El simulador avanza por pasos; la reproducción automática es opcional |
| Un sistema distribuido que se puede manipular en el navegador | [RaftScope](https://raft.github.io/) (controles exactos **[sin verificar]**) | El lector provoca la falla, no solo la mira |
| Widgets propios dentro de la prosa, con un marco compartido | [Josh Comeau](https://www.joshwcomeau.com/blog/how-i-built-my-blog-v2/) | Un único componente marco para todas las demos |
| Lección y ejercicio en la misma pantalla, con botón para ver la solución | [Tutorial de Svelte](https://svelte.dev/tutorial/svelte/welcome-to-svelte) | Las preguntas siempre permiten ver la respuesta |
| Cambios de código resaltados paso a paso | [Tutorial de React](https://react.dev/learn/tutorial-tic-tac-toe) | Se muestra lo que cambia, no el archivo entero otra vez |
| Prosa vinculada a líneas de código resaltadas | Stripe Docs **[sin verificar en esta investigación]** | El simulador resalta la línea activa |
| Preguntas conceptuales dentro del texto | [The Rust Book, versión de Brown](https://rust-book.cs.brown.edu/) | Preguntas de predicción, sin puntaje |

**Evidencia que guía las decisiones**

- En visualización de algoritmos, cómo la usa el estudiante pesa más que lo que se le muestra ([Hundhausen y otros, 24 estudios](https://www.academia.edu/15636659/A_Meta_Study_of_Algorithm_Visualization_Effectiveness)). Por eso el simulador pide una predicción antes de mostrar el resultado.
- El aprendizaje activo mejoró los exámenes 0,47 desvíos estándar en [225 estudios STEM](https://pmc.ncbi.nlm.nih.gov/articles/PMC4060654/). Son cursos universitarios, no sitios web.
- En el Rust Book, solo cerca del 2 % de 62.526 lectores respondió una pregunta del último capítulo, y el capítulo de ownership fue un punto fuerte de abandono. Las mejores preguntas fueron las conceptuales ([Crichton y Krishnamurthi](https://arxiv.org/html/2401.01257v1)). Consecuencia: el valor tiene que llegar en la primera visita.

## 2. Funcionalidades

Complejidad: S (una pieza aislada), M (varias piezas), L (la más costosa del proyecto).

### Primera versión

| Funcionalidad | Problema que resuelve | Complejidad | Por qué ahora |
|---|---|---|---|
| **Camino visible** de cero a experto, en la portada | "No sé por dónde empezar ni cuánto falta" | S | Es la estructura del producto |
| **8 a 12 lecciones** en MDX | Aprender los conceptos en orden | L (contenido) | Es el producto |
| **Simulador de ejecución durable** con Event History | "No entiendo qué significa que el código sobreviva" | L | Es lo que distingue al sitio |
| **Fallas dentro del simulador**: matar el Worker, perder la respuesta, API caída | "¿Qué pasa si se cae justo acá?" | M | Cubre el playground de fallas sin crear otro producto |
| **Español e inglés** | Leer en el idioma propio sin perder los términos reales | M | Decisión del dueño. El costo mayor es mantener los textos |
| **Progreso local** en `localStorage` | "¿Dónde había quedado?" | S | Da continuidad sin cuentas |
| **Preguntas de predicción**, 1 a 3 por lección | Creer que se entendió | S | Alto valor y sin servidor |
| **Glosario** | Términos nuevos en cadena | S | La audiencia llega sin vocabulario. Es una sola página |
| **Búsqueda** estática | Encontrar una respuesta puntual | S | [Pagefind](https://pagefind.app/docs/multilingual/) separa los índices por idioma y soporta español |
| **Una hoja de referencia**: timeouts y retries | Duda recurrente al programar | S | Una sola, para validar si se usa |
| **Página de versiones** | "¿Este ejemplo vale para mi versión?" | S, con mantenimiento | La pidió el dueño. Cada dato lleva fuente y fecha de revisión |
| **Repositorio de ejemplos** ejecutables | Pasar de leer a programar | M | Reemplaza la ejecución en el navegador |
| **Reportar un error** con un issue prellenado | Corregir contenido | S | Es un enlace |

### Después

| Funcionalidad | Condición para construirla |
|---|---|
| Playground libre, con varias fallas por ejecución | Que el simulador guiado se use y se pidan combinaciones |
| Escenario "cambié el código": error de no determinismo | Primera extensión del simulador, junto a la lección de versionado |
| Más hojas de referencia, como checklist de producción | Que la primera reciba visitas recurrentes |
| Segundo lenguaje de SDK | Pedidos concretos. Ver la nota de abajo |
| Lecciones en Markdown plano para asistentes de IA | Barato, pero no ayuda al objetivo inicial |
| Abrir los ejemplos en un entorno en la nube | Si instalar el entorno local resulta una barrera |

### Rechazadas

| Funcionalidad | Motivo |
|---|---|
| **Cuentas y login** | Agregan servidor, datos personales y una barrera. El progreso local cubre la necesidad |
| **Ejecución de código en el navegador** | Un Worker real necesita el Temporal Service, y el SDK de TypeScript usa un [puente entre su Core y Node](https://www.npmjs.com/package/@temporalio/core-bridge), que es un addon nativo **[sin verificar]**. [WebContainers](https://developer.stackblitz.com/platform/webcontainers/troubleshooting-webcontainers) no ejecuta addons nativos que no estén compilados a WebAssembly. La alternativa son máquinas por usuario, con costo y abuso |
| **Tutor de IA** | Costo por uso y respuestas erróneas difíciles de controlar. La documentación oficial ya ofrece "Ask AI" |
| **Comentarios** | Moderación y spam. Los issues de GitHub alcanzan |
| **Selector de lenguaje de SDK** | Decisión del dueño: solo TypeScript |
| **Puntos, rachas, certificados** | No enseñan Temporal |
| **Simulador propio de retries** | [Temporal ya tiene uno](https://docs.temporal.io/demos/activity-retry-simulator). Se enlaza |

**Qué mantiene posible un segundo lenguaje.** El código vive en archivos reales bajo `examples/typescript/` y las lecciones lo importan por fragmentos con nombre. La prosa explica el concepto, y lo específico de TypeScript va en un bloque identificado. El simulador refiere a pasos con id, no a números de línea. No se construye nada más por adelantado.

## 3. El interactivo principal: "Matá al Worker"

### 3.1 Objetivo

En unos dos minutos, el lector debe poder responder:

1. ¿Dónde vive el estado cuando el proceso muere?
2. ¿Qué vuelve a ejecutarse y qué no?
3. ¿Por qué una Activity tiene que ser idempotente?

### 3.2 El Workflow

```ts
import { proxyActivities, sleep } from '@temporalio/workflow';
import type * as activities from './activities';

const { chargeCard, sendReceipt } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 seconds',
});

export async function orderWorkflow(orderId: string) {
  const paymentId = await chargeCard(orderId);
  await sleep('1 day');
  await sendReceipt(orderId, paymentId);
}
```

Tiene lo mínimo: un efecto que no debe repetirse, una espera imposible de sostener en memoria y un valor (`paymentId`) que debe sobrevivir. La audiencia reconoce el problema, porque hoy lo resuelve con una cola, un cron y una tabla de estados.

### 3.3 Pantalla

```
+--------------------------------------------------------------+
| Paso 9 de 16. El Worker B ejecuta el código desde el inicio  |
+---------------------------+----------------------------------+
| CÓDIGO                    | TEMPORAL SERVICE                 |
| > const paymentId =       | Event History                    |
|     await chargeCard()    |  5 ActivityTaskScheduled         |
|     leído del evento 7    |  6 ActivityTaskStarted           |
|   await sleep('1 day')    |  7 ActivityTaskCompleted  <----- |
|   await sendReceipt()     | Pendiente: nada                  |
+---------------------------+----------------------------------+
| WORKER                    | MUNDO EXTERIOR                   |
| A: caído                  | Cobros realizados: 1             |
| B: paymentId = "pay_81"   | Recibos enviados: 0              |
+---------------------------+----------------------------------+
| [Anterior] [Siguiente] [Reproducir]  ----o------  [Reiniciar]|
| Provocar: [Matar Worker] [Perder la respuesta] [API caída]   |
+--------------------------------------------------------------+
```

- **Código**: la línea activa y, en el replay, de qué evento salió cada resultado.
- **Worker**: el proceso y las variables en memoria. Al morir, la memoria se vacía a la vista.
- **Temporal Service**: la Event History, que solo crece, y aparte lo pendiente.
- **Mundo exterior**: contadores de efectos reales. Es la prueba de que el replay no vuelve a cobrar.

**Detalle de fidelidad.** `ActivityTaskStarted` [no se escribe en la historia hasta que la Activity termina](https://docs.temporal.io/references/events). Mientras corre, el simulador la muestra en "Pendiente", con su número de intento. Los reintentos tampoco agregan un evento por intento ([Retry Policies](https://docs.temporal.io/encyclopedia/retry-policies)).

### 3.4 Estados

| Estado | Qué ve el lector | Controles activos |
|---|---|---|
| Inicial | Primer cuadro, narración y el botón "Siguiente" destacado | Siguiente, Reproducir |
| Avanzando | Cambia lo que corresponde a ese paso | Todos; cada falla solo cuando es posible, con el motivo si no lo es |
| Predicción | Pregunta breve con tres opciones y "Saltar" | Opciones, Saltar |
| Worker caído | Memoria vacía, historia intacta, reloj que avanza | Siguiente |
| Replay | Etiqueta "Replay", cursor en la línea 1, historia sin eventos nuevos | Todos menos las fallas |
| En vivo otra vez | Desaparece "Replay" y la historia vuelve a crecer | Todos |
| Terminado | Resumen de tres frases y qué escenario probar después | Reiniciar, otros escenarios |

### 3.5 Recorrido principal: el Worker muere durante la espera

| Paso | Código | Event History | Worker y mundo exterior |
|---|---|---|---|
| 1 | Todavía no corre | 1 `WorkflowExecutionStarted`, 2 `WorkflowTaskScheduled` | Worker A espera trabajo |
| 2 | Cursor en `chargeCard` | 3 `WorkflowTaskStarted` | A ejecuta el Workflow |
| 3 | Suspendido en `await` | 4 `WorkflowTaskCompleted`, 5 `ActivityTaskScheduled` | A envió un Command |
| 4 | Suspendido | Sin cambios. Pendiente: `chargeCard`, intento 1 | A llama a la API. Cobros: 1 |
| 5 | Suspendido | 6 `ActivityTaskStarted`, 7 `ActivityTaskCompleted` con `"pay_81"` | El resultado ya es durable |
| 6 | Cursor en `sleep` | 8 a 10, Workflow Task; 11 `TimerStarted` | A guarda `paymentId` en memoria |
| 7 | Nadie lo ejecuta | Sin cambios | **El lector mata a A.** Memoria vacía |
| 8 | **Predicción**: "Cuando arranque el Worker B, ¿se vuelve a cobrar?" | Sin cambios | El reloj avanza un día |
| 9 | Nadie lo ejecuta | `TimerFired`, `WorkflowTaskScheduled` | El timer vive en el Service, no en el Worker |
| 10 | Cursor en la primera línea, "Replay" | `WorkflowTaskStarted` | B pide la historia |
| 11 | `chargeCard` devuelve `"pay_81"`, "leído del evento 7" | Se resalta el 7, sin eventos nuevos | Cobros: **sigue en 1** |
| 12 | `sleep` termina al instante, "leído de TimerFired" | Se resalta `TimerFired` | B recuperó `paymentId` |
| 13 | Cursor en `sendReceipt`, fin del replay | `WorkflowTaskCompleted`, `ActivityTaskScheduled` | Desde acá es trabajo nuevo |
| 14 | Suspendido | Pendiente: `sendReceipt` | B envía. Recibos: 1 |
| 15 | Fin de la función | `ActivityTaskStarted`, `ActivityTaskCompleted`, nueva Workflow Task | |
| 16 | Terminado | `WorkflowExecutionCompleted` | Cobros: 1. Recibos: 1 |

La secuencia sigue el [recorrido oficial de Event History en TypeScript](https://docs.temporal.io/encyclopedia/event-history/event-history-typescript). **Punto a validar:** tras la caída puede aparecer un `WorkflowTaskTimedOut` por la [Sticky Queue](https://docs.temporal.io/sticky-execution), según cuándo murió el Worker. Se resuelve grabando la historia real, como indica 3.8.

### 3.6 Las otras dos fallas

**Perder la respuesta.** El Worker cobra y se corta antes de informar. El Service [no detecta la caída por sí mismo](https://docs.temporal.io/encyclopedia/detecting-activity-failures): espera el Start-To-Close Timeout y reintenta. El contador pasa a **Cobros: 2**. Un interruptor, "usar clave de idempotencia", repite el escenario y deja el contador en 1. Es el contrapeso honesto del recorrido principal: Temporal no elimina la necesidad de idempotencia.

**API caída.** El intento falla y espera 1 s, 2 s, 4 s, según la [política por defecto](https://docs.temporal.io/encyclopedia/retry-policies). La API vuelve y el Workflow sigue sin código de reintento. Enlaza al simulador oficial para probar otros valores.

### 3.7 Teclado, lector de pantalla y móvil

**Teclado**
- Todos los controles son botones nativos, y la línea de tiempo es un `input type="range"`. No hay atajos globales.
- Las fallas no disponibles siguen enfocables con `aria-disabled` y explican el motivo.
- El foco no se mueve al avanzar. En una predicción pasa al enunciado, y al responder vuelve a "Siguiente".
- No hay acciones que exijan arrastrar. Cumple [WCAG 2.2, 2.5.7](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/).

**Lector de pantalla**
- Una región `aria-live="polite"` lee una frase por paso: "Paso 11. `chargeCard` devuelve pay_81 desde el evento 7. No se vuelve a cobrar."
- En reproducción automática solo anuncia los hitos: caída, inicio y fin del replay, final.
- La Event History es una lista ordenada. El estado nunca depende solo del color.
- Debajo hay una transcripción completa en HTML, que también es la versión sin JavaScript.

**Movimiento**: con `prefers-reduced-motion`, los pasos cambian sin animación y "Reproducir" no aparece.

**Móvil**
- Orden: narración, una línea fija con Worker y cobros, panel principal, controles.
- El panel alterna entre "Código" e "Historia" con [pestañas accesibles](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/).
- En el replay, el evento de origen aparece **dentro** del código, bajo su línea. Así no hace falta ver dos paneles a la vez.
- Controles de 44 px como meta propia. El mínimo AA es 24 px.

### 3.8 Modelo técnico

- Función pura: `simulate(escenario, falla) -> cuadros[]`. La interfaz solo recorre un índice. No usa reloj real, azar ni red.
- Una falla por ejecución. Las combinaciones son finitas y se prueban todas.
- Estado en la URL, por ejemplo `?fault=kill-worker&step=11`, para compartir y para conservarlo al cambiar de idioma. Un valor inválido vuelve al paso 1 sin mostrar error.
- **Las historias se graban, no se inventan.** Cada escenario se ejecuta contra un servidor local de Temporal, se exporta la Event History y un test compara los tipos y el orden de los eventos. Al subir la versión del SDK, se repite.
- Un texto visible aclara: "Simulación guiada. El tiempo está comprimido."

## 4. Arquitectura de información

### 4.1 Sitemap

```
/                                     redirección temporal a /es/ o /en/
/{lang}/                              promesa, simulador y camino completo
/{lang}/learn/{slug}/                 lección, publicada o próxima
/{lang}/reference/                    índice de referencia
/{lang}/reference/glossary/           una página, con anclas por término
/{lang}/reference/timeouts-and-retries/
/{lang}/reference/versions/
/{lang}/about/                        autoría, independencia, revisión, privacidad
/404                                  una página en los dos idiomas
```

No hay una página aparte para el camino: la portada es el camino. Tampoco hay blog, precios ni panel de usuario.

**Navegación**: Camino, Referencia, Buscar, selector de idioma. En una lección se suman el nivel actual, anterior y siguiente, y un índice de la página en pantallas anchas. En móvil, el camino se abre desde un botón con texto, "Lección 4 de 35". Los totales siguen la propuesta de [02-path-de-aprendizaje.md](02-path-de-aprendizaje.md): 35 lecciones en siete niveles, 10 listas al lanzar.

### 4.2 Idiomas

**URLs.** Los dos idiomas llevan prefijo y comparten el slug en inglés: `/es/learn/event-history/` y `/en/learn/event-history/`. Los términos quedan en inglés de todos modos, y un slug común hace que cambiar de idioma sea solo cambiar el prefijo. Google [recomienda URLs distintas por idioma](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites).

**Entrada por `/`.** Solo la raíz redirige, de forma temporal y según `Accept-Language`, con inglés como respaldo. Las páginas internas **nunca** redirigen, porque Google desaconseja las redirecciones automáticas por idioma. Se implementa con [`redirects` y `has`](https://vercel.com/docs/project-configuration/vercel-json) en `vercel.json`. Vercel avisa que `has` no funciona en `vercel dev`, así que se prueba en un deployment de preview.

**Selector.**
- Es un enlace normal, "English" o "Español", sin banderas.
- Lleva a la misma lección y conserva el ancla y el estado del simulador. Para eso, los encabezados usan ids explícitos, iguales en ambos idiomas.
- El progreso se guarda por id de lección, no por URL. Cambiar de idioma no lo pierde.
- Si un enlace externo abre el idioma que el lector no usa, el selector está visible en la cabecera. No hay ventana emergente.

**hreflang.** Cada página se lista a sí misma y a su par, con URL absoluta y de forma recíproca, [como exige Google](https://developers.google.com/search/docs/specialty/international/localized-versions). `x-default` apunta a `/` en la portada y a la versión inglesa en el resto. Cada idioma es su propia canónica. `<html lang>` es `es` o `en`.

**Traducción faltante o desactualizada.** Un manifiesto único define cada lección: id, orden, nivel, duración, prerrequisitos, estado y número de revisión. Cada archivo de idioma declara qué revisión refleja.

| Situación | Qué ve el lector | Buscadores |
|---|---|---|
| Al día en ambos | Nada especial | Indexada, con hreflang |
| Un idioma quedó atrás | Aviso breve al inicio: "La versión en inglés tiene cambios del 12 de enero que todavía no están acá", con enlace | Indexada, con hreflang |
| Falta un idioma | Página corta en el idioma del lector: título, resumen y "Leer en inglés". No hay 404 ni se mezclan idiomas sin aviso | `noindex`, sin hreflang |
| El cambio corrige un error técnico | No se publica hasta corregir los dos idiomas | Igual que al día |

En el lanzamiento, el build falla si una lección publicada no existe en ambos idiomas. Las correcciones de estilo no suben la revisión.

### 4.3 Lecciones próximas

El objetivo es mostrar el alcance real sin prometer de más.

**En el camino**
- La lección aparece en su lugar, con título, una línea de resumen y la etiqueta escrita "Próximamente". Nada de candados, que sugieren pago o bloqueo.
- El texto mantiene contraste AA. No se comunica solo con gris.
- El encabezado dice la verdad: "35 lecciones, 10 listas". Un nivel sin lecciones listas también lo dice.

**Su página**, en `/learn/{slug}/`, es corta y útil:
1. "Esta lección todavía no está escrita."
2. Qué se podrá hacer al terminarla, en dos o tres puntos.
3. Dónde aprenderlo hoy: uno a tres enlaces revisados a la documentación o los cursos oficiales.
4. La lección disponible más cercana.
5. "Seguir el avance", que abre su issue en GitHub. No se pide email.

**Comportamiento**
- Sin fechas prometidas.
- No cuenta en el progreso: "4 de 10 publicadas".
- "Siguiente" la saltea y lo explica: "Sigue la lección 8. La 7, Nexus, está en preparación."
- Aparece en la búsqueda interna con su etiqueta, porque enlaza a una respuesta real. Lleva `noindex` y queda fuera del sitemap XML.
- Al publicarse conserva la URL. Quien ya visitó el sitio ve "Nueva" en el camino.

**Recomendación para elegir las 8 a 12:** un tramo continuo desde el inicio hasta un hito real. Las 10 del currículo lo cumplen: terminan con Activities que se pueden reintentar sin repetir su efecto. Lecciones sueltas en cada nivel se ven completas, pero dejan huecos en los prerrequisitos.

## 5. Flujos

### 5.1 Primera visita

1. Entra por `/` y llega a la portada en su idioma.
2. Lee una frase concreta sobre el problema y una línea para quién es: "Si ya usás colas, cron y tablas de estado, esto es para vos."
3. Ve el simulador listo. Avanza, mata al Worker y predice.
4. Al terminar: "Empezar la lección 1". Debajo está el camino completo.
5. Termina la lección, la marca como completada y sigue.

| Caso | Respuesta |
|---|---|
| No usa el simulador | El camino y el botón a la lección 1 están visibles sin usarlo |
| JavaScript falla o está bloqueado | Transcripción en HTML. Las lecciones se leen igual |
| Conexión lenta | El primer cuadro llega como HTML; los controles se activan al cargar |

### 5.2 Vuelve a seguir aprendiendo

1. La portada muestra arriba "Continuar: Retries y timeouts", con "4 de 10 publicadas".
2. Abre la lección al inicio, con enlace a la última sección vista.
3. Si estudiaba en el otro idioma, el enlace respeta ese idioma.

| Caso | Respuesta |
|---|---|
| Sin progreso | No hay bloque vacío; se ve la portada normal |
| Progreso borrado | Igual que la primera visita. Puede marcar lecciones a mano desde el camino |
| `localStorage` bloqueado | El sitio funciona. Al marcar una lección avisa que no se va a recordar |
| Datos corruptos o de una versión vieja | Se descartan los inválidos y se conservan los ids reconocidos |
| Terminó todo lo publicado | "Completaste las 10 lecciones publicadas", con recursos oficiales y el repositorio |

Safari puede borrar el almacenamiento local [tras siete días de uso del navegador sin interacción con el sitio](https://www.simoahava.com/privacy/first-party-cookies-webkit-revisited/). Se aclara en "Acerca de", junto a que el progreso queda en ese navegador.

### 5.3 Dev con experiencia que busca una respuesta

1. Abre la búsqueda y escribe "heartbeat".
2. Ve resultados con su tipo: Referencia, Glosario, Lección, Próximamente.
3. Abre la hoja de timeouts en la sección exacta.
4. Encuentra respuesta corta, tabla, código y enlace a la fuente oficial.

| Caso | Respuesta |
|---|---|
| Sin resultados | Conserva el texto, sugiere el glosario y enlaza a docs.temporal.io |
| El índice no carga | "La búsqueda no está disponible", con enlace a Referencia y reintento |
| Escribe el término en español | El glosario guarda sinónimos: "reintentos" encuentra Retry Policy |
| El dato depende de la versión | Nota junto al dato, con enlace a Versiones |

### 5.4 Llega desde un buscador a mitad del camino

1. Abre `/es/learn/event-history/`.
2. Ve dónde está ("Nivel 1, lección 6 de 35"), qué aprenderá y qué conviene saber antes, con enlaces.
3. Los términos anteriores enlazan al glosario.
4. Puede leer solo esa lección. Al final elige entre la siguiente y "Empezar desde el principio".

| Caso | Respuesta |
|---|---|
| Le falta contexto | Los prerrequisitos se resumen en una línea cada uno, sin bloquear el paso |
| Llega a una lección próxima | La página de 4.3 |
| URL cambiada | Redirección permanente; los slugs publicados no se borran |
| URL inexistente | 404 en ambos idiomas, con camino y búsqueda |

## 6. Anatomía de una lección

Meta: 8 a 12 minutos, una idea principal.

| Orden | Bloque | Por qué está ahí |
|---|---|---|
| 1 | Ubicación, título, duración | Orienta a quien llega desde un buscador |
| 2 | "Al terminar vas a poder...", con uno a tres resultados | Permite decidir si vale la pena seguir |
| 3 | Antes de empezar | Solo si hay prerrequisitos |
| 4 | **El problema**, con lo que ya usa: cola, cron o tabla de estados | Conecta con lo conocido antes de nombrar algo nuevo |
| 5 | **Predicción o demo** | Expone la intuición, que puede ser errónea |
| 6 | **La idea**, en texto corto y un diagrama | El nombre llega después de la experiencia |
| 7 | **El código**, en pasos con cambios resaltados | Pasa de la idea a lo que va a escribir |
| 8 | **En producción**: qué falla y qué decidir | Separa responsabilidades, límites y telemetría desde temprano |
| 9 | **Comprobar**: una o dos preguntas con explicación | Recuperar la idea y corregirla |
| 10 | **Para llevar**: tres frases | Sirve al volver |
| 11 | Ejecutarlo: comando y enlace al ejemplo | Práctica real |
| 12 | Fuentes, versión probada y fecha de revisión | Confianza y mantenimiento |
| 13 | Marcar como completada, siguiente disponible, reportar un error | Cierre y continuidad |

Los bloques 3, 5, 8 y 11 son opcionales. Si no aportan, no aparecen. No hay más de un interactivo por idea, y todo diagrama tiene un equivalente en texto.

## 7. Stack

Versiones en npm al 2026-12-16: Next.js 16.5.2, Astro 7.5.2, SvelteKit 3.5.3, Starlight 0.43.3, Pagefind 1.6.0, `@temporalio/workflow` 1.28.0.

| Criterio | Astro + MDX + Preact | Next.js + MDX | SvelteKit |
|---|---|---|---|
| JavaScript en una página solo de texto | [Ninguno por defecto](https://docs.astro.build/en/reference/directives-reference/) | React y el router | Se puede desactivar con [`csr = false`](https://svelte.dev/docs/kit/page-options) |
| Interactivos dentro de la prosa | Islas en MDX, con carga al hacerse visibles | Componentes cliente en MDX | Buenos, pero Markdown requiere una herramienta adicional **[compatibilidad actual sin verificar]** |
| Contenido tipado | [Colecciones con esquema](https://docs.astro.build/en/guides/content-collections/) incluidas | [`@next/mdx` no lee frontmatter por defecto](https://nextjs.org/docs/app/guides/mdx) | A armar |
| Dos idiomas | [Rutas i18n](https://docs.astro.build/en/guides/internationalization/) con prefijo para todos | [Segmento `[lang]`](https://nextjs.org/docs/app/guides/internationalization) y `alternates` para hreflang | A armar |
| Vercel | [Estático sin configuración](https://vercel.com/docs/frameworks/frontend/astro) | Integración nativa | Adaptador o salida estática |

**Medición propia.** Construí la misma página mínima, MDX con un botón contador, con configuración por defecto y salida estática. Sumé el JavaScript que referencia el HTML, comprimido con gzip:

| Página | Astro + Preact | Next.js |
|---|---|---|
| Solo texto | 0 kB | unos 136 kB |
| Con un contador | unos 8 kB | unos 137 kB |

La cifra de Next.js excluye unos 39 kB de un archivo `noModule` que los navegadores modernos no descargan. En ambos casos quedan fuera unos 2 kB de scripts en línea. Next.js envía React también en páginas de texto. No medí SvelteKit, ni probé estas páginas en un navegador.

### Recomendación: Astro, salida estática, Preact solo en los interactivos

1. El sitio es texto con pocas zonas interactivas, que es el caso para el que Astro está hecho.
2. Los esquemas de contenido permiten que el build rechace una lección sin traducción, sin fuentes o sin versión.
3. Sin servidor ni base de datos hay menos que mantener.
4. El modelo del simulador es TypeScript puro. Si cambia el framework, se conserva.

**Astro directo, no Starlight.** [Starlight](https://starlight.astro.build/guides/i18n/) ofrece idiomas, hreflang, navegación y búsqueda, y sería lo más rápido para una documentación estándar. Este sitio necesita una portada, un camino y una lección propios. Además, Starlight muestra el contenido del idioma por defecto cuando falta una traducción, que no es lo definido en 4.2, y su [versión 0.43 trajo cambios incompatibles](https://github.com/withastro/starlight/releases) en estilos. Son pocas plantillas, así que conviene hacerlas a medida y usar Pagefind directamente.

**Riesgos**
- Cloudflare [compró la empresa detrás de Astro](https://astro.build/blog/joining-cloudflare/) en enero de 2026. Sigue con licencia MIT y promete soportar otras plataformas. La salida estática reduce la dependencia.
- Astro 7 cambió su [procesador de Markdown](https://docs.astro.build/en/guides/upgrade-to/v7/) y dejó de instalar el de remark y rehype. Hay que probar temprano los ids explícitos y el resaltado de código.

**Cuándo elegir Next.js:** si se planean cuentas, datos por usuario o funciones de servidor, o si el equipo solo quiere mantener React.

**Estructura mínima**

```
src/content/lessons/manifest.yaml
src/content/lessons/es/*.mdx
src/content/lessons/en/*.mdx
src/content/glossary/
src/simulator/          modelo puro, textos por idioma, historias grabadas
src/components/
examples/typescript/    proyecto real, probado en CI
```

## 8. Requisitos medibles

### Accesibilidad
- WCAG 2.2 AA en ambos idiomas.
- Cero errores de axe en CI para portada, lección, lección próxima, referencia y 404.
- El recorrido completo del simulador se puede hacer solo con teclado y con VoiceOver y NVDA. Prueba manual antes de lanzar.
- Sin pérdida de contenido a 320 px de ancho ni con zoom al 400 %.

### Rendimiento
- Percentil 75, según los [umbrales de Web Vitals](https://web.dev/articles/vitals): LCP hasta 2,5 s, INP hasta 200 ms, CLS hasta 0,1. Meta interna: LCP de 1,8 s.
- JavaScript comprimido: hasta 15 kB en una lección sin interactivo y hasta 45 kB con el simulador, sin contar la búsqueda, que se carga al abrirla.
- Lighthouse móvil de 95 o más en las plantillas principales.

### SEO
- 100 % de las páginas publicadas con título, descripción y canónica propios.
- 100 % de los pares con hreflang recíproco, comprobado en el build.
- Cero enlaces internos rotos. Los externos se revisan cada semana.
- Las páginas próximas y las traducciones faltantes quedan fuera del sitemap XML.

### Exactitud del contenido
- Cada lección declara la versión del SDK y la fecha de revisión.
- Los ejemplos compilan y pasan sus tests en CI. Los fragmentos se importan de ahí, no se copian.
- Una lección sin revisar por seis meses genera un issue.

### Métricas de éxito sin rastreo invasivo

[Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy) no usa cookies de terceros y descarta la sesión a las 24 horas. En el [plan Hobby](https://vercel.com/docs/analytics/limits-and-pricing) incluye 50.000 eventos y un mes de datos, pero **no eventos personalizados**. Pro sí los incluye.

| Métrica | Hipótesis para los primeros 90 días | Plan |
|---|---|---|
| Visitas a la lección 1 sobre visitas a la portada | 30 % | Hobby |
| Visitas a la lección 3 sobre la lección 1 | 35 % | Hobby |
| Entradas desde buscadores | Crecen mes a mes | Hobby, con copia mensual |
| Reparto entre español e inglés | Sin meta; orienta la inversión | Hobby |
| Simulador iniciado y terminado | 40 % inicia, la mitad termina | Requiere Pro |
| Errores técnicos reportados y tiempo de corrección | Corrección en 7 días | GitHub |

Son proporciones de visitas agregadas, no de personas. No se guardan respuestas, búsquedas ni progreso. Antes del lanzamiento, cinco devs de la audiencia usan el simulador y responden las tres preguntas de 3.1. Meta: cuatro de cinco aciertan las tres.

## 9. Decisiones para el dueño

| Decisión | Recomendación |
|---|---|
| **Nombre y dominio** | Elegir uno propio y aclarar que el sitio es independiente. Temporal Technologies [tiene registros de "TEMPORAL"](https://trademarks.justia.com/owners/temporal-technologies-inc-4448907) y su sitio se titula "Learn Temporal". Su [página de marca](https://temporal.io/brand) no explica el uso del nombre por terceros; conviene consultarles |
| **Stack** | Astro estático |
| **Plan de Vercel** | Hobby al inicio, si su uso permitido encaja con el proyecto **[condiciones de uso comercial sin verificar]**. Pro solo si hace falta medir el simulador |
| **Repositorio** | Público, con una licencia para el código y otra para el contenido. "Reportar un error" y "Seguir el avance" dependen de que lo sea |
| **Voz en español** | Elegir entre voseo rioplatense y español neutro. Recomiendo neutro por alcance. Los ejemplos de este documento usan voseo y se ajustan |
| **Mantenimiento** | Nombrar quién revisa versiones y traducciones cada mes. Sin responsable, la página de versiones no debería salir |

### Diferencias con el currículo que hay que cerrar

| Tema | Este documento | [Currículo](02-path-de-aprendizaje.md) | Propuesta |
|---|---|---|---|
| Ejemplo | Pedido: cobrar, esperar, enviar recibo | Taller de reparación, para no repetir el dominio oficial | Usar el taller. El recorrido no cambia: cobrar, esperar, avisar |
| Escenario "cambié el código" | Después | Primera versión, lección 2.1 | Lanzar primero "matar el Worker" y "perder la respuesta". Sumar el cambio de código si la lección 2.1 lo necesita al lanzar |
| Escenario "API caída" | Primera versión | Código y enlace al simulador oficial | Es el primero en recortarse |

## 10. Riesgos principales

| Riesgo | Mitigación |
|---|---|
| El simulador enseña algo falso | Historias grabadas y comparadas en CI |
| Dos idiomas duplican el trabajo | Manifiesto único, revisiones y 10 lecciones como objetivo |
| El camino parece vacío | Cifras visibles, tramo continuo y páginas próximas con recursos |
| El simulador demora el lanzamiento | Primero el recorrido principal; después las otras dos fallas |
