# Path de aprendizaje: de cero a experto en Temporal

Propuesta curricular para el PRD. Fuentes consultadas el 2026-12-16.

**Decisiones ya fijadas por el dueño:** contenido en español e inglés desde el lanzamiento, con los términos de Temporal en inglés; código y ejercicios solo en TypeScript; público backend que no conoce Temporal pero ya trabaja con APIs, colas o cron; primera versión con el path completo visible, 8 a 12 lecciones terminadas y el resto marcado como próximo.

**Marcas usadas**
- `[estado]`: la lección depende del estado actual de una función. Confirmar con la investigación de versiones antes de escribirla.
- `[sin verificar]`: no pude comprobarlo.
- `[criterio]`: recomendación mía, sin una fuente que la respalde directamente.

## Resumen

- Siete niveles (0 a 6), 35 lecciones, unas 27 horas de estudio estimadas.
- Un solo sistema de ejemplo: **Taller**, un servicio de reparación de equipos. Una reparación dura días, espera a personas, depende de proveedores y no puede perderse.
- Un solo simulador propio, reutilizado con distintos escenarios. El resto son diagramas, comparaciones de código y prosa.
- Primera versión: 10 lecciones, desde "por qué" hasta Activities que se pueden reintentar sin daño.
- La ventaja más clara está en español. En inglés, el material oficial ya es muy bueno y el sitio tiene que ganar por recorrido y práctica, no por cobertura.

## 1. Qué existe hoy

### Material oficial

| Recurso | Qué ofrece | Qué hace bien |
| --- | --- | --- |
| [Cursos de learn.temporal.io](https://learn.temporal.io/courses/) | Ocho cursos gratuitos y a ritmo propio: 101 (2 h), 102 (4 h), errores (2,5 h), versioning (1,5 h), datos (2 h), interacción (3 h), Worker Versioning (1 h) y Cloud (1 h) | Ejercicios reales y buen orden interno. Seis de los ocho figuran con TypeScript en el listado |
| [Tutoriales](https://learn.temporal.io/tutorials/) | 31 ítems según los contadores de la página; [seis entradas en TypeScript](https://learn.temporal.io/tutorials/typescript/) | Proyectos completos, varios hasta el despliegue |
| [See Temporal in Action](https://learn.temporal.io/see-temporal-in-action/) | Demo de unos 30 minutos, sin código ni registro: se apagan partes de una app de entregas y se observa la recuperación | Muestra el valor antes de explicar la teoría |
| [Recorrido del Event History en TypeScript](https://docs.temporal.io/encyclopedia/event-history/event-history-typescript) | Paso a paso interactivo que une código, Commands, Events, caída del Worker, replay y un caso no determinista | Es la mejor explicación de replay que encontré |
| [Demos interactivas](https://docs.temporal.io/demos/llms.txt) | Retry Policy y timeouts, Priority y Fairness, Standalone Activities, tuning de Workers | Cubren justo los temas con muchos parámetros |
| [Design Patterns](https://docs.temporal.io/design-patterns) y [Best Practices](https://docs.temporal.io/best-practices) | Catálogo de patrones con código, ventajas y errores comunes; guías de Workers, alertas, Namespaces y pruebas | Referencia profunda y actualizada en 2026 |
| [samples-typescript](https://github.com/temporalio/samples-typescript) | Un proyecto por función o patrón | Código ejecutable y con actividad reciente |
| [Learning path del Platform Hub](https://go.temporal.io/platform-hub/learning-path) | Ruta por perfil: plataforma, desarrollo e IA | Ya separa por roles |

**Certificación:** no encontré examen, certificación ni insignia oficial en las páginas de cursos, la ruta oficial ni las búsquedas. El [catálogo del curso 101 en TypeScript](https://temporal.talentlms.com/catalog/info/id:135) solo indica que hay que completar todas las unidades. No entré con una cuenta, así que queda `[sin verificar]` si se emite un certificado al terminar.

### Material de la comunidad

- [100 Temporal Mistakes](https://github.com/jlegrone/100-temporal-mistakes), de Jacob LeGrone: la mejor lista de errores reales que encontré. Está incompleta y tiene licencia CC BY-NC 4.0. Se enlaza y se usa para priorizar temas; no se copia.
- [Anti-patrones de Temporal, parte 1](https://temporal.io/blog/spooky-stories-chilling-temporal-anti-patterns-part-1): historias que superan límites, cambios sin versionar, desconocer Reset.
- [Learning Temporal the hard way](https://derivai.substack.com/p/learning-temporal-the-hard-way): relato de aprendizaje. Las primeras trabas fueron el tamaño de los datos, la estructura del código y el determinismo.

### Material en español

- No encontré versión oficial: `docs.temporal.io/es`, `learn.temporal.io/es` y `temporal.io/es` devuelven 404.
- [Artículo en dev.to sobre Sagas](https://dev.to/merolhack/mas-alla-del-eventual-consistency-resolviendo-el-laberinto-de-transacciones-multi-vendor-con-4f62), con TypeScript y nivel intermedio.
- [Ensayo en srdata.dev](https://srdata.dev/en/escritos/temporal-io-orquestacion-ejecucion-durable.html), traducido de un original en español, con Python y enfoque conceptual.
- [Curso pago de G-Talent](https://www.g-talent.net/products/arquitectura-de-microservicios-orq-temporal-spring-boot), de 39 clases con Java y Spring Boot. Datos tomados del buscador; la página no me respondió, así que el contenido queda `[sin verificar]`.
- No revisé YouTube de forma directa. Que la búsqueda no mostrara charlas en español no prueba que no existan.

### El hueco, por audiencia

| | Español | Inglés |
| --- | --- | --- |
| **Problema** | No encontré un recorrido gratuito, ordenado y en TypeScript | Hay mucho material, repartido entre docs, cursos con registro, tutoriales y demos |
| **Qué aporta el sitio** | El recorrido completo, con términos en inglés para poder pasar a la documentación oficial | Un solo hilo con un solo sistema, sin registro, partiendo de colas y cron, con una prueba de salida por nivel |
| **Fuerza de la ventaja** | Alta | Moderada: compite con material oficial gratuito y muy bueno |

Consecuencias para el producto:

1. No competir como referencia. Cada lección enseña una idea y enlaza a la página oficial para el detalle.
2. No rehacer las demos oficiales de reintentos, Priority y Fairness o tuning. Se enlazan con una consigna concreta.
3. El recorrido oficial de replay es lineal: se avanza y se retrocede. El nuestro solo vale la pena si la persona **decide** cuándo falla el Worker, **predice** el resultado y **cambia** el código.

## 2. Principios del recorrido

- **Partir de lo conocido.** Cada lección empieza con algo que la persona ya resolvió con una cola, un cron o una columna `status`.
- **Una idea por lección.** Si necesita dos, son dos lecciones.
- **Primero el fallo, después la función.** Ningún concepto aparece antes del problema que resuelve.
- **Tamaño máximo:** 600 a 700 palabras de prosa por idioma, un visual y un bloque de código principal. `[criterio]` Cada palabra se escribe, revisa y actualiza dos veces.
- **Estructura fija:** situación, idea, visual o código, error común, comprobación breve, enlace oficial.
- **La profundidad va en capas.** Lo avanzado aparece como "Para más adelante", con enlace al nivel correspondiente.

### Puente desde lo que ya conocen

| Hoy usan | En Temporal | Dónde se rompe la analogía |
| --- | --- | --- |
| Job en una cola | Activity Execution, o [Standalone Activity](https://docs.temporal.io/standalone-activity) si es un solo paso `[estado]` | Un proceso de varios pasos es un Workflow, no una cadena de jobs |
| Proceso consumidor | Worker | El Worker también ejecuta la lógica de coordinación |
| Cron | [Schedule](https://docs.temporal.io/schedule) | Controla qué pasa si una ejecución se superpone con la anterior |
| Columna `status` más un cron que busca pendientes | Variables del Workflow y Timers durables | El estado se reconstruye desde el Event History |
| Webhook que actualiza una fila | Signal o Update | El mensaje llega a una ejecución concreta |
| Lock para no procesar dos veces | [Workflow Id](https://docs.temporal.io/workflow-execution/workflowid-runid) | Garantiza una sola ejecución abierta con ese Id; no vuelve idempotentes los efectos externos |
| Dead letter queue | Ejecución fallida o pendiente, visible y consultable | No hay mensaje que reinyectar: se corrige y se continúa, o se usa Reset |
| Clave de idempotencia | La misma clave de idempotencia | Sigue siendo necesaria |

## 3. Los siete niveles

| Nivel | Resultado | Lecciones | Tiempo |
| --- | --- | --- | --- |
| 0. Orientarse | Decide si un problema necesita Temporal | 4 | 1 h |
| 1. Construir | Ejecuta un Workflow propio y explica qué hizo | 4 | 2 h |
| 2. Resistir | Construye procesos que soportan fallos sin duplicar efectos | 6 | 3,5 h |
| 3. Esperar | Modela procesos de días con personas y otros sistemas | 6 | 4 h |
| 4. Cambiar | Modifica código con ejecuciones en curso | 5 | 4 h |
| 5. Operar | Lleva Temporal a producción y responde a incidentes | 6 | 6 h |
| 6. Diseñar | Define y defiende una arquitectura para varios equipos | 4 | 7 h |
| **Total** | | **35** | **27,5 h** |

**Base de los tiempos.** Son estimaciones mías `[criterio]`: 12 a 20 minutos por lección más el ejercicio y la prueba. Las contrasté con las [duraciones oficiales](https://learn.temporal.io/courses/), que suman unas 17 horas y no incluyen un nivel de diseño ni uno completo de operación. Conviene medir a cinco personas en los niveles 0 a 2 antes de publicar los tiempos como promesa.

**Límite honesto:** completar el nivel 6 demuestra criterio de diseño. La experiencia experta también exige haber operado un sistema real.

### Nivel 0. Orientarse

- **Resultado:** explica qué fallo resuelve Temporal y elige entre función, cola, cron o Workflow.
- **Requisitos:** haber trabajado con APIs y con colas o cron.

| # | Lección | Idea única | Error que elimina |
| --- | --- | --- | --- |
| 0.1 | El proceso que se cae a la mitad | Coordinar varios pasos obliga a guardar en qué punto quedó cada uno | "Con reintentos en la cola alcanza" |
| 0.2 | Durable Execution en una pantalla | El código continúa porque su progreso quedó registrado fuera del proceso | "Temporal guarda una copia de la memoria" |
| 0.3 | Quién hace qué | Client pide, Temporal Service registra y reparte, Worker ejecuta | "Temporal ejecuta mi código en su servidor" |
| 0.4 | Cuándo no usar Temporal `[estado]` | La herramienta depende de los pasos, la espera y el costo de perder el estado | "Todo lo asíncrono merece un Workflow" |

- **Ejercicio:** clasificar seis procesos del Taller, por ejemplo enviar un recibo, generar el reporte nocturno o gestionar una reparación.
- **Prueba de salida:** dado un proceso propio, completar una ficha con pasos, esperas, efectos externos y herramienta elegida. Se compara con una guía de evaluación.

### Nivel 1. Construir

- **Resultado:** crea, ejecuta e inspecciona un Workflow con dos Activities.
- **Requisitos:** nivel 0, TypeScript básico y Node.js instalado.

| # | Lección | Idea única | Error que elimina |
| --- | --- | --- | --- |
| 1.1 | Tu primer Workflow | Un servidor local, un Worker y un Client bastan para empezar | "Necesito montar un clúster para probar" |
| 1.2 | El Workflow decide, la Activity actúa | Separar coordinación de efectos define todo el diseño | "Una Activity es solo una función auxiliar" |
| 1.3 | Leer un Event History | Cada paso deja un rastro que permite explicar la ejecución | "Es un log más" |
| 1.4 | Workflow Id: la identidad del proceso | Un Id de negocio evita dos ejecuciones abiertas del mismo proceso | "Un UUID al azar siempre es mejor" |

- **Ejercicio:** implementar `repairWorkflow` con `diagnoseDevice` y `createQuote`. Detener el Worker durante el diagnóstico y volver a iniciarlo.
- **Prueba de salida:** a partir de un Event History exportado, responder qué terminó, qué espera y qué ocurrirá al iniciar un Worker.

### Nivel 2. Resistir

- **Resultado:** diseña Activities que fallan, se reintentan y se compensan sin dejar efectos duplicados.
- **Requisitos:** nivel 1.

| # | Lección | Idea única | Error que elimina |
| --- | --- | --- | --- |
| 2.1 | Replay: por qué el Workflow debe ser determinista | El código se vuelve a ejecutar y debe pedir los mismos pasos en el mismo orden | "Replay vuelve a ejecutar las Activities" |
| 2.2 | Los timeouts responden preguntas distintas | Cada timeout detecta una clase de problema | "Un timeout alto es más seguro" |
| 2.3 | Reintentar o rendirse | La Retry Policy maneja lo transitorio; los errores permanentes deben cortar | "Debo escribir mi propio bucle de reintentos" |
| 2.4 | Idempotencia: el efecto que no se repite | Una Activity puede ejecutarse más de una vez aunque su efecto ya haya ocurrido | "Temporal garantiza exactamente una vez" |
| 2.5 | Heartbeat: trabajo largo con señales de vida | Un Heartbeat detecta caídas pronto y guarda progreso | "Start-To-Close alcanza para una tarea de una hora" |
| 2.6 | Saga: deshacer en orden | Cada paso con efecto registra cómo compensarse | "Un `catch` equivale a un rollback" |

- **Ejercicio:** el proveedor de repuestos acepta la compra y corta la conexión antes de responder. Lograr que exista una sola compra. Después, hacer fallar el cobro y liberar el repuesto.
- **Prueba de salida:** las pruebas del repositorio inyectan tres fallos: caída del Worker, respuesta perdida y error permanente. Deben pasar sin compras duplicadas ni reintentos inútiles.

**Precisiones de TypeScript que la lección debe respetar**

- En el SDK de TypeScript, [`Math.random()`, `Date` y `setTimeout()` se reemplazan por versiones deterministas](https://docs.temporal.io/develop/typescript/workflows/basics). El ejemplo habitual de "`Date.now()` rompe el replay" no sirve aquí. El caso correcto es **cambiar el orden de los pasos con ejecuciones en curso**.
- Lanzar un `Error` común en un Workflow hace fallar y reintentar el Workflow Task. Lanzar `ApplicationFailure` hace fallar la ejecución ([código del SDK](https://github.com/temporalio/sdk-typescript/blob/main/packages/common/src/failure.ts)).
- Los intentos intermedios de una Activity [no aparecen uno por uno en el Event History](https://docs.temporal.io/references/events#activitytaskstarted). El Event de inicio se escribe cuando la Activity se cierra.

### Nivel 3. Esperar

- **Resultado:** modela procesos que duran días, reciben mensajes y pueden cancelarse.
- **Requisitos:** nivel 2.

| # | Lección | Idea única | Error que elimina |
| --- | --- | --- | --- |
| 3.1 | Dormir tres días | Un Timer durable no ocupa un proceso esperando | "Para esperar necesito un cron" |
| 3.2 | Signal, Query y Update | Se elige según si se escribe, se lee o se necesita respuesta | "Signal y Update son lo mismo" |
| 3.3 | Cancelar no es terminar | Cancelar permite limpiar; terminar cierra sin avisar al código | "Terminate es la forma normal de detener" |
| 3.4 | Schedules: un cron que se puede operar | La superposición y la recuperación son decisiones explícitas | "Schedule es solo una expresión cron" |
| 3.5 | Paralelo primero, Child Workflow después | Un Child Workflow se justifica por límites, ciclo de vida u otro responsable | "Cada subproceso merece un Child Workflow" |
| 3.6 | Procesos sin final | Continue-As-New mantiene el proceso y renueva su historial | "Un Workflow puede crecer para siempre" |

- **Ejercicio:** pedir la aprobación del presupuesto, recordar a las 24 horas, vencer a las 72 y permitir que el cliente cancele.
- **Prueba de salida:** pruebas con salto de tiempo para cuatro finales: aprobado, rechazado, vencido y cancelado con el repuesto ya comprado.

### Nivel 4. Cambiar

- **Resultado:** despliega cambios sin romper ejecuciones en curso y se recupera de un mal despliegue.
- **Requisitos:** nivel 3.

| # | Lección | Idea única | Error que elimina |
| --- | --- | --- | --- |
| 4.1 | Probar tres días en segundos | El entorno de pruebas puede saltar el tiempo | "Los Workflows largos no se pueden probar" |
| 4.2 | Replay en CI | Los historiales reales detectan cambios incompatibles antes de desplegar | "Si pasan las pruebas unitarias, es seguro" |
| 4.3 | Patching: dos caminos en un código | Un parche separa ejecuciones viejas y nuevas, y después se retira | "Puedo borrar el camino viejo al desplegar" |
| 4.4 | Worker Versioning `[estado]` | Cada ejecución puede quedar asociada a una versión del Worker | "Reemplaza siempre a Patching" |
| 4.5 | Volver de un mal despliegue | Primero se frena el daño; después se elige rollback, corrección o Reset | "Hay que terminar todo y empezar de nuevo" |

- **Ejercicio:** agregar una inspección de seguridad antes de reparar mientras hay tres reparaciones abiertas en puntos distintos.
- **Prueba de salida:** el replay de los tres historiales pasa en CI. La persona explica cuándo se puede retirar el parche.

### Nivel 5. Operar

- **Resultado:** lleva el Taller a producción, detecta problemas y sigue un procedimiento de recuperación.
- **Requisitos:** nivel 4 y nociones de contenedores y métricas.

| # | Lección | Idea única | Error que elimina |
| --- | --- | --- | --- |
| 5.1 | Cloud o self-hosted `[estado]` | La diferencia principal es qué parte opera tu equipo | "Con Cloud ya no opero nada" |
| 5.2 | Workers listos para producción | Redundancia, cierre ordenado y separación por Task Queue | "Un Worker alcanza porque Temporal es durable" |
| 5.3 | Las primeras cinco alertas | Se empieza por lo que detiene ejecuciones | "CPU y memoria muestran la salud" |
| 5.4 | Encontrar y seguir una ejecución | Search Attributes, logs y trazas responden preguntas distintas | "Con los logs alcanza" |
| 5.5 | Dónde está el cuello de botella | Slots, pollers, caché y recursos fallan de forma distinta | "Si hay atraso, agrego Workers" |
| 5.6 | Datos: tamaño y privacidad `[estado]` | Lo que entra en el historial se guarda, pesa y puede leerse | "Los datos quedan solo en mi Worker" |

- **Ejercicio:** conectar métricas y trazas, definir las [cinco alertas iniciales recomendadas](https://docs.temporal.io/best-practices/worker-alerting) y cifrar el código de desbloqueo del equipo.
- **Prueba de salida:** simulacro con tres fallos: todos los Workers caídos, proveedor lento y cambio no determinista. Se entrega causa, evidencia, acción y verificación. Se apoya en la guía de [pruebas previas a producción](https://docs.temporal.io/best-practices/pre-production-testing).

### Nivel 6. Diseñar

- **Resultado:** define límites, responsables, capacidad y evolución de una plataforma con varios equipos.
- **Requisitos:** nivel 5. Se recomienda haber operado un Workflow real.

| # | Lección | Idea única | Error que elimina |
| --- | --- | --- | --- |
| 6.1 | Namespaces, Task Queues y responsables | Los límites técnicos deben seguir aislamiento y propiedad | "Un Namespace por microservicio, siempre" |
| 6.2 | Nexus: contratos entre equipos `[estado]` | Un equipo ofrece operaciones sin exponer sus Workflows | "Un Child Workflow sirve para cruzar equipos" |
| 6.3 | Volumen sin saturar a nadie `[estado]` | Se protege al proveedor y a cada cliente, además del Worker | "Más paralelismo siempre es más rápido" |
| 6.4 | Revisar una arquitectura | Las decisiones se defienden con fallos, costos y responsables | "Seguir un patrón conocido basta" |

- **Ejercicio:** extender el Taller a 200 sucursales, con un equipo separado de Repuestos y campañas masivas de retiro de equipos.
- **Prueba de salida:** documento de diseño de dos páginas con límites, modelo de fallos, estimación de Events, alertas, plan de versionado y costos. Se evalúa con una rúbrica pública.

**Cómo se comprueba el avance.** Las pruebas de los niveles 1 a 4 se ejecutan en un repositorio de ejercicios; las de los niveles 0, 5 y 6 usan rúbricas. El sitio no puede verificar quién hizo el trabajo, así que conviene llamarlo "nivel completado" y no "certificación".

## 4. Sistema de ejemplo

### Dominios que conviene evitar

El material oficial ya usa pedidos y entregas, [viajes](https://learn.temporal.io/tutorials/python/trip-booking-app/), [suscripciones](https://learn.temporal.io/tutorials/typescript/recurring-billing-system/), verificación de antecedentes, campañas de correo, audiolibros, [aprobación de documentos y programas de puntos](https://docs.temporal.io/guides/llms.txt).

### Candidatos

| Criterio | A. Taller de reparación | B. Valija perdida | C. Cadena de frío de vacunas |
| --- | --- | --- | --- |
| Se entiende sin explicación | Alto | Alto | Medio |
| Dura días y espera personas | Alto | Alto | Medio |
| Efectos que hay que compensar | Alto: repuesto, turno, cobro | Bajo | Medio |
| Trabajo largo con progreso | Alto: copia de datos | Medio: búsqueda | Alto: sensores |
| Motivo natural para versionar | Alto: cambia el proceso con equipos en el taller | Medio | Alto |
| Dato sensible creíble | Alto: código de desbloqueo | Alto: documentos | Medio |
| Crece a varios equipos | Alto: sucursales y Repuestos | Alto: aerolíneas | Alto |
| Riesgo | Comprar el repuesto puede parecer un pedido | Saga forzada | Exige conocimiento del dominio |

**Recomendación: A, Taller.** Es el único que cubre todos los niveles sin forzar ningún concepto. No encontré este dominio en los listados oficiales que revisé. La compra del repuesto debe quedar como un paso y nunca como el centro del relato.

**Flujo completo:** recibir → diagnosticar → copiar datos → presupuestar → esperar aprobación → comprar repuesto → reparar → cobrar → avisar → entregar.

### Evolución del sistema

| Nivel | Qué se agrega |
| --- | --- |
| 0 | El proceso dibujado con cola, cron y columna `status` |
| 1 | `repairWorkflow` con diagnóstico y presupuesto |
| 2 | Compra del repuesto, copia de datos, cobro y compensaciones |
| 3 | Aprobación, recordatorios, cancelación y reporte diario |
| 4 | Nueva inspección de seguridad con reparaciones abiertas |
| 5 | Despliegue, alertas, trazas y cifrado |
| 6 | 200 sucursales, equipo de Repuestos y retiros masivos |

### Fallos y lo que enseñan

| Qué sale mal | Concepto | Lección |
| --- | --- | --- |
| El Worker cae después del diagnóstico | Durable Execution y replay | 0.2, 2.1 |
| Dos empleados registran el mismo equipo | Workflow Id | 1.4 |
| El servicio de diagnóstico no responde | Start-To-Close Timeout | 2.2 |
| El modelo del equipo no existe | Error no reintentable | 2.3 |
| El proveedor recibió la compra, pero se perdió la respuesta | Idempotencia | 2.4 |
| La copia de datos se corta al 80 % | Heartbeat con progreso | 2.5 |
| El cobro falla con el repuesto reservado | Saga | 2.6 |
| El cliente tarda cuatro días en contestar | Timer y mensajes | 3.1, 3.2 |
| El cliente retira el equipo a mitad del proceso | Cancelación y limpieza | 3.3 |
| El reporte de ayer sigue corriendo | Overlap Policy de un Schedule | 3.4 |
| La ficha de un equipo recibe eventos durante años | Continue-As-New | 3.6 |
| Se agrega una inspección con reparaciones abiertas | Patching y Worker Versioning | 4.3, 4.4 |
| Ningún Worker toma tareas, aunque el servicio funciona | Métricas del Worker | 5.3 |
| El código de desbloqueo se lee en la Web UI | Payload Codec | 5.6 |
| Una sucursal grande demora a las demás | Priority y Fairness | 6.3 |
| Repuestos cambia su Workflow y rompe al Taller | Nexus | 6.2 |

**Regla bilingüe:** identificadores y código en inglés, iguales en ambos idiomas. Solo se traducen la prosa, las etiquetas y los mensajes del simulador.

## 5. Cómo explicar cada concepto

| Concepto | Formato | Motivo |
| --- | --- | --- |
| Durable Execution | **Simulador** | Hay que provocar la caída para creer la recuperación |
| Event History | **Simulador** | Se relaciona una línea de código con sus Events |
| Replay y determinismo | **Simulador** | El error aparece al comparar dos ejecuciones en el tiempo |
| Idempotencia | **Simulador** | El momento exacto del fallo cambia el resultado |
| Versionado | **Simulador**, más adelante | Conviven dos versiones y varias ejecuciones |
| Client, Service, Worker y Task Queue | Diagrama estático | Es una relación de responsabilidades |
| Workflow y Activity | Comparación de código | El límite se ve al mover una línea |
| Timeouts | Diagrama con cuatro escenarios fijos | Importa el intervalo que cubre cada uno |
| Retry Policy | Código y enlace al [simulador oficial](https://docs.temporal.io/demos/activity-retry-simulator) | Ya existe una herramienta para explorar valores |
| Heartbeat | Diagrama de línea de tiempo | Dos casos, con y sin Heartbeat, son suficientes |
| Saga | Código junto a un diagrama de orden inverso | La clave es cuándo se registra cada compensación |
| Timers | Comparación de código | Cron más columna `status` frente a una línea |
| Signal, Query y Update | Tabla de decisión y código | Es una elección entre opciones |
| Cancelación y terminación | Diagrama de dos caminos | Uno pasa por el código y el otro no |
| Continue-As-New | Diagrama estático | Una cadena de ejecuciones con el mismo Workflow Id |
| Pruebas y CI | Código | Es una práctica que se copia y adapta |
| Métricas y alertas | Tabla de síntoma, causa y acción | Se consulta durante un incidente |
| Tuning | Prosa breve y [simulador oficial](https://docs.temporal.io/demos/worker-tuning-simulator) | Rehacerlo cuesta mucho y aporta poco |
| Cloud, Namespaces y Nexus | Diagrama y tabla de decisión | Son límites y responsabilidades |

### Un simulador, varios escenarios

Se construye **un solo componente** con cuatro zonas: código, Worker, Event History y mundo exterior. Cada lección carga un escenario distinto.

| Escenario | Acción de la persona | Lección |
| --- | --- | --- |
| A. Detener el Worker | Elige el momento de la caída y lo reinicia | 0.2 |
| B. Predecir el siguiente Event | Responde antes de avanzar | 1.3 |
| C. Cambiar el orden | Intercambia dos pasos con una ejecución abierta | 2.1 |
| D. Perder la respuesta | Corta la red antes o después del efecto, con y sin clave | 2.4 |
| E. Desplegar una versión nueva | Elige qué versión recibe cada ejecución | 4.3, 4.4 |

**Por qué se justifica:** estos conceptos dependen del momento en que algo ocurre y la persona necesita decidirlo. Un diagrama muestra un solo caso. El recorrido oficial ya cubre la versión lineal, así que sin decisión ni predicción este componente no aporta lo suficiente.

**Condiciones**

- Escenarios finitos y guionados. No ejecuta código arbitrario ni pretende ser un servidor de Temporal, y lo dice en pantalla.
- Los Events de cada escenario se comparan con historiales reales exportados con [`temporal workflow show --output json`](https://docs.temporal.io/cli/command-reference/workflow#show).
- Textos separados del componente para ambos idiomas.
- Uso con teclado, respeto por movimiento reducido y una versión en texto de cada escenario.
- **Corte:** si el tiempo no alcanza, se entregan A y C. B y D pasan a diagramas.

## 6. Del path a los roles

| Rol | Niveles | Debe dominar | Prueba que lo demuestra |
| --- | --- | --- | --- |
| **Backend** | 0 a 3 | Separar Workflow y Activity, timeouts, idempotencia, mensajes y pruebas básicas | Nivel 3 completo |
| **Senior** | 0 a 4, más 5.3 y 5.4 | Cambios seguros, replay en CI, Sagas, revisión de código y diagnóstico | Desplegar un cambio incompatible sin afectar ejecuciones |
| **Plataforma o SRE** | 0, 1, 2.1, 2.2, 4.4, 4.5 y 5 completo; luego 6.1 y 6.3 | Workers, capacidad, alertas, seguridad, despliegue y recuperación | Simulacro del nivel 5 |
| **Arquitectura** | 0 a 3, 4.3, 4.4, 5.1, 5.6 y 6 completo | Cuándo no usar Temporal, límites, contratos, costos y propiedad | Documento del nivel 6 |

La separación de responsabilidades se enseña en tres escalas: Workflow y Activity (1.2), aplicación y plataforma (5.1 y 5.2), y entre equipos (6.1 y 6.2).

En el sitio alcanza con un filtro por rol sobre el mismo path. Crear cuatro recorridos multiplicaría el mantenimiento en dos idiomas.

## 7. Primera versión

### Las 10 lecciones

| Orden | Lección | Visual principal |
| --- | --- | --- |
| 1 | 0.1 El proceso que se cae a la mitad | Diagrama |
| 2 | 0.2 Durable Execution en una pantalla | Simulador A |
| 3 | 0.3 Quién hace qué | Diagrama |
| 4 | 1.1 Tu primer Workflow | Código |
| 5 | 1.2 El Workflow decide, la Activity actúa | Comparación de código |
| 6 | 1.3 Leer un Event History | Simulador B |
| 7 | 2.1 Replay y determinismo | Simulador C |
| 8 | 2.2 Los timeouts responden preguntas distintas | Diagrama |
| 9 | 2.3 Reintentar o rendirse | Código |
| 10 | 2.4 Idempotencia | Simulador D |

**Qué logra la persona:** ejecuta un Workflow, explica cómo se recupera y escribe Activities que se pueden reintentar sin repetir su efecto. Estimo unas cuatro horas con los ejercicios `[criterio]`.

**Por qué 10 y no 12:** son 20 versiones de texto para escribir y mantener. Diez forman un recorrido continuo; dos más mejoran la cobertura, pero no lo completan.

**Si sobra capacidad, en este orden:** 2.6 Saga y 5.3 Las primeras cinco alertas. La segunda adelantaría contenido de producción, que de otro modo no aparece en el lanzamiento.

### También entra

- El path completo de 35 lecciones. Las próximas muestran título, resultado esperado y enlace oficial, sin fecha prometida.
- Un repositorio de ejercicios en TypeScript con punto de partida, solución y pruebas para los niveles 1 y 2. La prueba del nivel 2 se limita a las lecciones publicadas.
- Un glosario bilingüe corto con los términos que no se traducen.
- En cada lección: fecha de revisión y versión del SDK usada.

### Espera

| Qué | Motivo |
| --- | --- |
| 0.4, 1.4, 2.5 y 2.6 | Completan los niveles 0 a 2; son la segunda entrega |
| Nivel 3 | Tercera entrega; abre los procesos con personas |
| Niveles 4 y 5 | Requieren más pruebas reales y dependen del estado de varias funciones |
| Nivel 6 | Tiene menos público al principio y necesita revisión de alguien con experiencia en producción |
| Simulador E | Depende de haber validado A a D |
| Cuentas, progreso en servidor y certificados | No hacen falta para aprender; el progreso puede guardarse en el navegador |

### Reglas de mantenimiento bilingüe

1. Una lección se publica cuando sus dos versiones están revisadas.
2. El código vive una sola vez y se ejecuta en CI.
3. Un cambio técnico actualiza ambos idiomas en el mismo cambio.
4. Los datos volátiles, como límites y estados de función, se enlazan o se guardan en un solo lugar.

### Cómo saber si funciona

Antes de escribir el nivel 3, probar con cinco personas del público definido, al menos dos por idioma:

- ¿Pueden explicar por qué replay no repite una Activity completada?
- ¿Resuelven el caso de la respuesta perdida sin ayuda?
- ¿Cuánto tardan de verdad por lección?

## 8. Lecciones que dependen del estado de una función

| Función | Lecciones | Qué confirmar |
| --- | --- | --- |
| Standalone Activities | 0.4 | La [documentación](https://docs.temporal.io/evaluate/features/job-queue) las da como Generally Available, con algunas operaciones en Public Preview |
| Worker Versioning y Upgrade on Continue-As-New | 4.4 | Estado, API de TypeScript y relación con Patching |
| Nexus | 6.2 | Estado en TypeScript y en self-hosted |
| Priority y Fairness | 6.3 | Estado y diferencias entre Cloud y self-hosted |
| Serverless Workers | 5.1 | Si merece mención o lección propia |
| External Storage | 5.6 | Estado y soporte en TypeScript |
| Operaciones sobre Activities y Workflow Pause | 4.5 | Si cambian el procedimiento de recuperación |

Ninguna de las 10 lecciones iniciales depende de estas funciones.

Dato que debe vivir en un solo lugar: el Event History tiene un [límite de 51.200 Events o 50 MB](https://docs.temporal.io/workflow-execution/limits), con aviso desde 10.240 Events o 10 MB.

## 9. Decisiones pendientes del dueño

| Decisión | Recomendación |
| --- | --- |
| Sistema de ejemplo | Taller |
| Alcance inicial | 10 lecciones; Saga y alertas solo si sobra capacidad |
| Simulador | Uno propio con escenarios A a D; mínimo aceptable, A y C |
| Ejercicios | Repositorio aparte, ejecutado en la máquina de cada persona |
| Reconocimiento | "Nivel completado", sin certificado |
| Revisión experta | Conseguir a alguien con Temporal en producción antes de publicar los niveles 5 y 6 |

## 10. Límites de esta investigación

- No completé los cursos oficiales. Usé sus páginas públicas, catálogos y repositorios.
- La búsqueda en español fue web; no revisé YouTube, Udemy ni comunidades cerradas de forma directa.
- No ejecuté código del SDK para esta propuesta. Cada ejemplo debe probarse antes de publicarse.
- Los tiempos por nivel son estimaciones y todavía no se midieron con estudiantes.
