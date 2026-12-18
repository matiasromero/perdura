# Temporal.io: estado actual (investigación técnica)

- **Fecha de corte:** 2026-12-16.
- **Alcance:** insumo para el PRD y las lecciones. Los ejemplos del sitio serán solo en TypeScript, por eso la sección 4 es la más profunda.
- **Fuentes:** documentación oficial (`docs.temporal.io`), changelog (`temporal.io/changelog`), releases y código de los repos `temporalio/*`, y npm.
- **Convenciones:** cada dato lleva su URL. `UNVERIFIED` marca lo que no pude confirmar. Los términos de Temporal quedan en inglés.

**Etapas de release** ([definición](https://docs.temporal.io/evaluate/product-release-stages)):

| Etapa | Qué significa para el sitio |
|---|---|
| Pre-release | Experimental. Self-hosted: abierta. Cloud: por invitación. Mencionar, no enseñar como base. |
| Public Preview | Temporal ya la recomienda para producción, con cambios de API mínimos. Enseñar con etiqueta visible. |
| GA | Estable. |

En el código de los SDKs aparece además la marca `@experimental` por API. No siempre coincide con la etapa de la documentación.

---

## 1. Versiones actuales

| Componente | Versión | Fecha | Madurez | Fuente |
|---|---|---|---|---|
| Temporal Server | v1.32.3 | 2026-12-07 | Estable | [release](https://github.com/temporalio/temporal/releases/tag/v1.32.3) |
| Temporal CLI | v1.10.2 | 2026-12-08 | Estable (incluye Server 1.32.3) | [release](https://github.com/temporalio/cli/releases/tag/v1.10.2) |
| Web UI | v2.60.1 | 2026-12-10 | Estable | [release](https://github.com/temporalio/ui/releases/tag/v2.60.1) |
| **SDK TypeScript** | **v1.28.0** | **2026-12-09** | **GA** (1.0: 2023-08-04) | [release](https://github.com/temporalio/sdk-typescript/releases/tag/v1.28.0) |
| SDK Go | v1.53.0 | 2026-12-08 | GA (1.0: 2020-09-30) | [release](https://github.com/temporalio/sdk-go/releases/tag/v1.53.0) |
| SDK Java | v1.42.0 | 2026-12-08 | GA (1.0: 2020-09-30) | [release](https://github.com/temporalio/sdk-java/releases/tag/v1.42.0) |
| SDK Python | 1.38.0 | 2026-12-09 | GA (1.0: 2023-01-05) | [release](https://github.com/temporalio/sdk-python/releases/tag/1.38.0) |
| SDK .NET | 1.23.0 | 2026-12-08 | GA (1.0: 2023-12-05) | [release](https://github.com/temporalio/sdk-dotnet/releases/tag/1.23.0) |
| SDK PHP | v2.21 | 2026-12-02 | Estable (1.0: 2021-03-05) | [releases](https://github.com/temporalio/sdk-php/releases) |
| SDK Ruby | v1.13.0 | 2026-12-08 | GA ([changelog](https://temporal.io/changelog/ruby-sdk-generally-available), 1.0: 2025-09-29) | [release](https://github.com/temporalio/sdk-ruby/releases/tag/v1.13.0) |
| SDK Rust | v1.4.0 | 2026-12-07 | GA ([changelog](https://temporal.io/changelog/rust-sdk-generally-available), 1.0: 2026-09-04) | [release](https://github.com/temporalio/sdk-rust/releases/tag/v1.4.0) |

Notas:
- El Server también mantiene las líneas v1.31.6 y v1.30.10, ambas del 2026-12-08 ([releases](https://github.com/temporalio/temporal/releases)).
- v1.10.3 a v1.10.5 del CLI son prereleases, no la versión estable ([releases](https://github.com/temporalio/cli/releases)).
- La UI embebida en el CLI 1.10.0 es v2.56.1, anterior a la UI suelta ([notas 1.10.0](https://github.com/temporalio/cli/releases/tag/v1.10.0)). Las capturas del sitio pueden diferir de lo que vea el lector.
- Swift, Haskell, Clojure y Scala son SDKs de terceros, sin soporte de Temporal ([SDKs](https://docs.temporal.io/encyclopedia/architecture/temporal-sdks)).

---

## 2. Qué cambió entre versiones

### 2.1 Server, últimos dos años y medio

Cada versión enlaza a sus notas.

| Versión | Fecha | Lo importante |
|---|---|---|
| [v1.24.0](https://github.com/temporalio/temporal/releases/tag/v1.24.0) | 2024-05-31 | Se elimina Standard Visibility ([docs](https://docs.temporal.io/visibility)). |
| [v1.25.0](https://github.com/temporalio/temporal/releases/tag/v1.25.0) | 2024-09-09 | Nexus opcional. Workflow Update en Public Preview. Estadísticas de backlog por Task Queue. |
| [v1.26.2](https://github.com/temporalio/temporal/releases/tag/v1.26.2) | 2024-12-23 | Workflow Update GA. Update-with-Start en Public Preview. |
| [v1.27.0](https://github.com/temporalio/temporal/releases/tag/v1.27.0) | 2025-02-22 | Nexus GA. Primeras APIs de Worker Deployment. No usar con SQL: ir a v1.27.1. |
| [v1.28.0](https://github.com/temporalio/temporal/releases/tag/v1.28.0) | 2025-06-27 | Update-with-Start GA. Worker Deployments en Public Preview. Se deprecan las APIs viejas de versioning. |
| [v1.29.0](https://github.com/temporalio/temporal/releases/tag/v1.29.0) | 2025-10-03 | Fairness en Pre-release. Eager Workflow Start activo por defecto. |
| [v1.30.1](https://github.com/temporalio/temporal/releases/tag/v1.30.1) | 2026-03-02 | Imágenes Docker reducidas, sin `tctl`. `auto-setup` deprecada. Comandos entre Namespaces desactivados por defecto. |
| [v1.31.0](https://github.com/temporalio/temporal/releases/tag/v1.31.0) | 2026-04-29 | Worker Versioning GA. Priority y Fairness GA. Standalone Activities en Public Preview. Serverless Workers en Pre-release. |
| [v1.32.0](https://github.com/temporalio/temporal/releases/tag/v1.32.0) | 2026-09-11 | Standalone Activities GA y activas por defecto. Eager Activity activo por defecto. Última versión con el versioning viejo. |

Dos aclaraciones:
- No existe release v1.30.0 en GitHub. La primera de la línea es v1.30.1. Motivo: UNVERIFIED.
- Las notas de 1.31 decían que el versioning viejo se iría en 1.32. Las de 1.32 lo corrigen: se elimina en **v1.33**.

Para actualizar un Server self-hosted hay que ir de a una minor, pasando por el último patch de cada una ([guía](https://docs.temporal.io/self-hosted-guide/upgrade-server)).

### 2.2 Estado de cada feature

| Feature | Estado hoy | Qué enseñar | Fuente |
|---|---|---|---|
| **Worker Versioning** (Worker Deployments) | GA desde Server 1.31 | Es la estrategia recomendada por defecto, antes que patching. | [docs](https://docs.temporal.io/production-deployment/worker-deployments/worker-versioning) |
| Build ID sets y assignment rules (2023) | Deprecado, sale en 1.33 | No enseñar. Solo advertir que existe en tutoriales viejos. | [legacy](https://docs.temporal.io/encyclopedia/worker-versioning-legacy) |
| Worker Controller (Kubernetes) | GA 2026-05-04 | Mención en despliegue. | [changelog](https://temporal.io/changelog/temporal-worker-controller-ga) |
| **Patching** (`patched`, GetVersion) | Soportado | Necesario con Auto-Upgrade o sin Worker Versioning. | [docs](https://docs.temporal.io/patching) |
| **Workflow Update** | GA (Server 1.26.2) | Base. | [docs](https://docs.temporal.io/encyclopedia/workflow-message-passing) |
| **Update-with-Start** | GA (Server 1.28) | Base. No es atómico, a diferencia de Signal-with-Start. | [docs](https://docs.temporal.io/sending-messages) |
| **Nexus** | GA | Avanzado: comunicación entre Namespaces y equipos. | [changelog](https://temporal.io/changelog/temporal-nexus-now-available), [docs](https://docs.temporal.io/nexus) |
| Standalone Nexus Operations | Public Preview | Mención. | [docs](https://docs.temporal.io/standalone-nexus-operation) |
| **Schedules** | Recomendado sobre Cron Jobs | Base. Cron sigue funcionando. | [schedule](https://docs.temporal.io/schedule), [cron](https://docs.temporal.io/cron-job) |
| Local Activities | Disponible, es una optimización | Intermedio. La Activity normal es el default. | [docs](https://docs.temporal.io/local-activity) |
| Eager Workflow Start | Public Preview | Avanzado, latencia. | [docs](https://docs.temporal.io/develop/worker-performance) |
| Workflow Pause | **Pre-release** | Solo mención. | [docs](https://docs.temporal.io/encyclopedia/workflow/workflow-pause) |
| Activity Operations (pause, unpause, reset, update options) | Public Preview | Operación. | [docs](https://docs.temporal.io/activity-operations) |
| **Standalone Activities** | GA 2026-09-15 | Intermedio: jobs durables sin Workflow. | [changelog](https://temporal.io/changelog/standalone-activities-durable-job-processing-ga), [docs](https://docs.temporal.io/standalone-activity) |
| **Priority y Fairness** | GA 2026-05-05 | Producción. | [changelog](https://temporal.io/changelog/priority-fairness-generally-available), [docs](https://docs.temporal.io/develop/task-queue-priority-fairness) |
| **Poller Autoscaling** | GA 2026-10-30 | Producción. | [changelog](https://temporal.io/changelog/poller-autoscaling-ga) |
| Autotuning por recursos (slots) | Último estado publicado: Public Preview (2024-11-12). Etapa actual **UNVERIFIED** | Para la mayoría, la guía recomienda slots fijos. | [changelog](https://temporal.io/changelog/resource-based-worker-auto-tuning-now-in-public-preview), [tuning](https://docs.temporal.io/develop/worker-performance/runtime-tuning) |
| Workflow Streams | Public Preview | Mención, útil con LLMs. | [docs](https://docs.temporal.io/workflow-streams) |
| External Storage (payloads grandes) | Public Preview | Producción, con etiqueta. | [docs](https://docs.temporal.io/external-storage) |
| Serverless Workers | Lambda y Cloud Run: Public Preview. AgentCore y Modal: Pre-release | Mención. Exigen Worker Versioning. | [docs](https://docs.temporal.io/serverless-workers) |
| Visibility | Una sola. "Standard" ya no existe y "Advanced" dejó de ser una distinción | Decir solo "Visibility". | [docs](https://docs.temporal.io/visibility) |
| `tctl` | Deprecado, fuera de las imágenes desde 1.30.1 | Usar `temporal`. | [1.30.1](https://github.com/temporalio/temporal/releases/tag/v1.30.1), [CLI 1.0](https://temporal.io/changelog/temporal-cli-reaches-1-0) |

Detalles que cambian cómo se explica:

- **Pinned vs Auto-Upgrade.** Pinned: la ejecución termina en la versión donde empezó, sin patching. Auto-Upgrade: pasa a la versión nueva, así que el código debe ser replay-safe. Guía oficial por duración ([docs](https://docs.temporal.io/production-deployment/worker-deployments/worker-versioning)):

  | Workflow | Comportamiento recomendado |
  |---|---|
  | Corto | Pinned |
  | Mediano, cruza deploys | Auto-Upgrade más patching |
  | Largo, con Continue-As-New | Pinned, actualizando al hacer Continue-As-New |
  | Largo, sin Continue-As-New | Auto-Upgrade más patching |

  Los rolling deployments no son compatibles con Worker Versioning. Estados de una versión: Inactive, Active, Draining, Drained.
- **Workflow Pause.** Pausado, los timers y timeouts siguen corriendo, los Signals se aceptan, y Updates y Queries se rechazan ([docs](https://docs.temporal.io/encyclopedia/workflow/workflow-pause)).
- **Priority.** Claves de 1 a 5, 1 es la más urgente, 3 el default. Activities y Child Workflows la heredan. Priority viene activa. Fairness se activa aparte y en Cloud tiene recargo por Action ([docs](https://docs.temporal.io/develop/task-queue-priority-fairness)).
- **Nexus.** Operación síncrona: hasta 10 s. Asíncrona: hasta 60 días. Entrega at-least-once ([docs](https://docs.temporal.io/nexus)).
- **Comandos entre Namespaces.** Child Workflow, Signal o cancel hacia otro Namespace quedan desactivados por defecto desde 1.30.1. El reemplazo es Nexus ([notas](https://github.com/temporalio/temporal/releases/tag/v1.30.1)).

### 2.3 IA

Temporal tiene una sección propia ([AI](https://docs.temporal.io/ai), [build with AI](https://docs.temporal.io/with-ai)). Para TypeScript hay guías de Vercel AI SDK, OpenAI Agents SDK, Google ADK, Strands y LangSmith ([integraciones](https://docs.temporal.io/develop/typescript/integrations)). Ver los cambios de paquete en 4.8. También hay un Docs MCP server, en `https://docs.temporal.io/api/mcp` (es un endpoint MCP, no una página).

### 2.4 Otras novedades que el brief no mencionaba

- **Environment Configuration**: la conexión se lee de un perfil o de variables de entorno, sin cambiar código entre local y Cloud ([docs](https://docs.temporal.io/develop/environment-configuration)). Conviene enseñarla desde la primera lección.
- **Temporal Proxy**, Public Preview: puede cifrar payloads antes de que salgan de la red propia ([docs](https://docs.temporal.io/production-deployment/temporal-proxy)).
- **Worker heartbeating**: los Workers aparecen en la UI con slots y CPU. Requiere Server 1.30 o superior ([docs](https://docs.temporal.io/develop/worker-performance), [worker health](https://docs.temporal.io/cloud/worker-health)).
- **`TemporalReportedProblems`**: Search Attribute que marca ejecuciones con Workflow Tasks que fallan repetidamente ([docs](https://docs.temporal.io/troubleshooting/execution-failures)).

---

## 3. Self-hosted, Cloud y diferencias entre SDKs

### 3.1 Desarrollo local

`temporal server start-dev` levanta Server, UI y el Namespace `default`, con base en memoria ([setup TS](https://docs.temporal.io/develop/typescript/set-up-your-local-typescript)). gRPC en el puerto 7233, UI en el 8233 ([CLI](https://docs.temporal.io/cli/setup-cli)). Reemplaza a la imagen `temporalio/auto-setup`, deprecada.

### 3.2 Self-hosted vs Temporal Cloud

| Tema | Self-hosted | Temporal Cloud |
|---|---|---|
| Qué operás vos | Server, base de datos, Visibility, upgrades y Workers | Solo los Workers |
| Código | Igual. Mover entre ambos no exige cambiarlo ([Namespaces](https://docs.temporal.io/best-practices/managing-namespace)) | Igual |
| Límites | Muchos configurables ([defaults](https://docs.temporal.io/self-hosted-guide/defaults)) | Fijos o por solicitud ([límites](https://docs.temporal.io/evaluate/cloud/limits)) |
| Alta disponibilidad | Multi-Cluster Replication, a tu cargo | Gestionada, con opción de réplicas. SLO interno: 99.99% ([SLO](https://docs.temporal.io/cloud/slo)) |
| Control de acceso | Sin RBAC ni auditoría de fábrica ([checklist](https://docs.temporal.io/self-hosted-guide/production-checklist)). Se arma con `Authorizer` y `ClaimMapper` ([seguridad](https://docs.temporal.io/self-hosted-guide/security)) | RBAC, API keys o mTLS ([seguridad](https://docs.temporal.io/evaluate/cloud/security)) |
| Capacidad | Los History Shards se fijan al crear el cluster y no se cambian después ([checklist](https://docs.temporal.io/self-hosted-guide/production-checklist)) | Gestionada |
| Soporte | Comunidad | Pago |
| Costo | Infraestructura y personas | Por Actions, Storage y plan ([pricing](https://docs.temporal.io/cloud/pricing)) |

Comparativa oficial: [Cloud vs self-hosted](https://docs.temporal.io/evaluate/features/cloud-vs-self-hosted-features).

En ambos casos **el Service nunca ejecuta tu código**: lo ejecutan tus Workers ([modelo](https://docs.temporal.io/encyclopedia/architecture/temporal-sdks)).

### 3.3 Comparación corta entre SDKs

| SDK | Cómo protege el determinismo | Modelo async en Workflows |
|---|---|---|
| **TypeScript** | Sandbox: bundle con Webpack en un contexto aislado. Reemplaza `Date`, `Math.random` y `setTimeout` ([docs](https://docs.temporal.io/develop/typescript/workflows/basics)) | Promises y `async/await` nativos |
| Python | Sandbox que reimporta módulos y bloquea llamadas conocidas. No aísla del todo ([docs](https://docs.temporal.io/develop/python/best-practices/python-sdk-sandbox)) | `asyncio` |
| Go | Sin sandbox. Analizador estático `workflowcheck` ([README](https://github.com/temporalio/sdk-go/blob/main/contrib/tools/workflowcheck/README.md)) | APIs propias en lugar de goroutines y channels |
| Java | Sin sandbox. APIs replay-safe provistas por el SDK ([docs](https://docs.temporal.io/develop/java/workflows/basics)) | Estilo síncrono con APIs del SDK |
| .NET | Detecta en runtime el uso del scheduler equivocado ([docs](https://docs.temporal.io/develop/dotnet/workflows/basics)) | `Task` con scheduler determinista |
| Ruby | Call tracer que lanza error ante llamadas ilegales ([docs](https://docs.temporal.io/develop/ruby/workflows/basics)) | Fibers deterministas |
| PHP | Reglas por convención ([docs](https://docs.temporal.io/develop/php/workflows/basics)) | Generators, sobre RoadRunner |
| Rust | Reglas por convención. Wrappers en lugar de `tokio` ([docs](https://docs.temporal.io/develop/rust/workflows/basics)) | Futures con `select!` y `join!` propios |

Brechas: la documentación no equivale a soporte real. PHP v2.21 agregó Standalone Activities y External Storage experimental ([releases](https://github.com/temporalio/sdk-php/releases)), y el repo de Ruby contiene un cliente Nexus para Workflows ([código](https://github.com/temporalio/sdk-ruby/blob/main/temporalio/lib/temporalio/workflow/nexus_client.rb)), aunque no encontré guías para eso en sus índices. El inventario exacto de brechas en PHP, Ruby y Rust queda **UNVERIFIED**. No afecta al sitio si todo es TypeScript.

---

## 4. TypeScript SDK en profundidad

Versión de referencia: **1.28.0**. Todos los paquetes `@temporalio/*` del SDK comparten versión y conviene fijarlos a la misma.

### 4.1 Runtime soportado

| Punto | Dato | Fuente |
|---|---|---|
| Node.js con soporte oficial | **20, 22 y 24** | [README v1.28.0](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/README.md) |
| Mínimo técnico (`engines`) | `>= 20.3.0` | [package.json](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/packages/worker/package.json) |
| Recomendación para producción | Solo versiones Active LTS o Maintenance LTS | [README](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/README.md) |
| Node 26 | No figura en la lista oficial. Que funcione: **UNVERIFIED** | [README](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/README.md) |
| Bun, Deno, Cloudflare Workers | Fuera del soporte oficial. Desde 1.27, Bun menor a 1.4.0 quedó excluido | [README](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/README.md), [1.27.0](https://github.com/temporalio/sdk-typescript/releases/tag/v1.27.0) |
| Vercel AI SDK y OpenAI Agents | Los paquetes 2.0.0 exigen Node `>= 22.12.0` | [npm](https://www.npmjs.com/package/@temporalio/vercel-ai-sdk), [npm](https://www.npmjs.com/package/@temporalio/openai-agents) |

**Recomendación para el sitio: Node 24.** Está en la lista oficial y cubre también los paquetes de IA.

El Worker depende de módulos nativos (Node-API), `worker_threads`, `vm` y `AsyncLocalStorage` ([README](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/README.md)). Por eso es un proceso Node de larga vida. Consecuencia para el sitio: la web puede vivir en Vercel, pero los ejemplos no deben sugerir correr un Worker tradicional dentro de una función web.

### 4.2 Paquetes

| Paquete | Para qué |
|---|---|
| `@temporalio/client` | Iniciar Workflows, Signals, Queries, Updates, Schedules, Standalone Activities |
| `@temporalio/worker` | Proceso Worker, bundling, `NativeConnection`, replay |
| `@temporalio/workflow` | Único paquete del SDK pensado para el código de Workflow |
| `@temporalio/activity` | Contexto de Activity, heartbeat, logger |
| `@temporalio/testing` | Server de test y mocks |
| `@temporalio/common` | Tipos compartidos, Data Converter, errores |
| `@temporalio/envconfig` | Conexión por perfil o variables |
| `@temporalio/nexus` | Handlers de Nexus |

Lista completa en el [repo](https://github.com/temporalio/sdk-typescript/tree/v1.28.0/packages). Proyecto nuevo: `npx @temporalio/create@latest` ([setup](https://docs.temporal.io/develop/typescript/set-up-your-local-typescript)).

**Dos conexiones distintas**, confusión típica: el Worker usa `NativeConnection` y la aplicación cliente usa `Connection` ([docs](https://docs.temporal.io/develop/typescript/workers/run-worker-process)).

### 4.3 Sandbox y bundling

- El código de Workflow se empaqueta con **Webpack** al crear el Worker y corre en un contexto aislado ([docs](https://docs.temporal.io/develop/typescript/workflows/basics)).
- La implementación son contextos `vm` de Node dentro de worker threads ([código](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/packages/worker/src/worker-options.ts)).
- `reuseV8Context` viene en `true`. El código reporta alrededor de 2/3 menos memoria en pruebas básicas ([código](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/packages/worker/src/worker-options.ts)).
- `Date`, `Math.random()` y `setTimeout()` son deterministas **dentro** del sandbox, así que se pueden usar. `FinalizationRegistry` y `WeakRef` no existen. `crypto.randomUUID()` no está disponible: usar `uuid4()` de `@temporalio/workflow` ([docs](https://docs.temporal.io/develop/typescript/workflows/basics)).
- No se pueden usar APIs de Node ni del DOM. `ignoreModules` sirve solo si el módulo no se usa en runtime.
- **No importar la implementación de las Activities en un Workflow.** Se importan solo los tipos (`import type`) y se invocan con `proxyActivities` ([docs](https://docs.temporal.io/develop/typescript/workflows/basics)).

| Entorno | Cómo registrar Workflows |
|---|---|
| Desarrollo | `workflowsPath`: empaqueta al arrancar |
| Producción | `bundleWorkflowCode()` en el build y `workflowBundle` en el Worker, para arrancar más rápido |

Fuente: [run a Worker](https://docs.temporal.io/develop/typescript/workers/run-worker-process). El sandbox ayuda, pero **no impide** romper el determinismo al cambiar el orden de los Commands entre deploys. Para eso están el versioning y el replay.

### 4.4 Testing y replay

Todo en la [guía de testing](https://docs.temporal.io/develop/typescript/best-practices/testing-suite). Temporal recomienda que la mayoría sean tests de integración.

| Qué probar | API | Notas |
|---|---|---|
| Activity aislada | `MockActivityEnvironment` | `run()`, evento `heartbeat`, `cancel()`. No aplica throttling de heartbeats. |
| Workflow con Activities falsas | `Worker.create({ activities: mocks })` más `worker.runUntil()` | Solo las Activities que use el Workflow. |
| Workflow con esperas largas | `TestWorkflowEnvironment.createTimeSkipping()` | `execute()` y `result()` saltan el tiempo solos. Con `start()` se avanza a mano con `testEnv.sleep()`. |
| Un historial | `Worker.runReplayHistory()` | Lanza `DeterminismViolationError` si el código no es compatible, `ReplayError` por otras causas. |
| Muchos historiales | `Worker.runReplayHistories()` con `client.workflow.list().intoHistories()` | Devuelve un iterador. **Hay que revisar `result.error` y fallar el CI**. |

Trampas:
- El tiempo es global por instancia de `TestWorkflowEnvironment`. Tests con tiempos distintos van en serie o en instancias separadas.
- Jest 27 o superior, con `testEnvironment: 'node'`. `jsdom` no funciona. La guía trae ejemplos de Jest y Mocha. No encontré una guía oficial de Vitest: UNVERIFIED.
- Replay en CI: bajar historiales recientes, abiertos y cerrados, de cada Task Queue afectada. Cuidado con datos personales en esos archivos ([safe deployments](https://docs.temporal.io/develop/safe-deployments)).

### 4.5 Interceptors

Funcionan como middleware, en cadena con `next` ([docs](https://docs.temporal.io/develop/typescript/workers/interceptors)).

| Interceptor | Intercepta |
|---|---|
| `WorkflowClientInterceptor` | Llamadas del Client (start, signal) |
| `WorkflowInboundCallsInterceptor` | Entrada al Workflow: ejecución, Signals, Queries |
| `WorkflowOutboundCallsInterceptor` | Salida del Workflow: Activities, Timers |
| `ActivityInboundCallsInterceptor` | Ejecución de una Activity |
| `NexusInboundCallsInterceptor` y `NexusOutboundCallsInterceptor` | Operaciones Nexus |

Usos: tracing, autorización, tags de métricas, logs. Los de Workflow corren dentro del sandbox, así que siguen sus reglas. Los Plugins, que agrupan configuración reutilizable, siguen marcados como experimentales ([código](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/packages/worker/src/worker-options.ts)).

### 4.6 Observabilidad

Fuente general: [observability TS](https://docs.temporal.io/develop/typescript/platform/observability).

- **Métricas.** Se configuran una vez por proceso con `Runtime.install({ telemetryOptions: { metrics } })`, antes de crear Workers. Dos salidas: `prometheus: { bindAddress }` (endpoint para scraping) u `otel: { url }` (collector gRPC).
- **Tags.** `globalTags` agrega equipo, servicio y entorno. Nunca IDs de Workflow o de cliente, por cardinalidad.
- **Logs.** En Workflows, el `log` de `@temporalio/workflow`: evita duplicados en replay. En Activities, el `log` de `@temporalio/activity`: agrega contexto. Ambos pasan por el logger del Runtime, que se puede reemplazar.
- **Tracing con OpenTelemetry.** Hay dos paquetes:

| Paquete | OpenTelemetry JS | Estado |
|---|---|---|
| [`interceptors-opentelemetry`](https://github.com/temporalio/sdk-typescript/tree/v1.28.0/contrib/interceptors-opentelemetry) | v1 | Es el de la documentación y los samples |
| [`interceptors-opentelemetry-v2`](https://github.com/temporalio/sdk-typescript/tree/v1.28.0/contrib/interceptors-opentelemetry-v2) | v2 | **Experimental** |

Los dos **producen historiales incompatibles**: cambiar de uno a otro puede romper el replay de Workflows abiertos ([README v2](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/contrib/interceptors-opentelemetry-v2/README.md)). Es un cambio que requiere versioning.

### 4.7 Opciones del Worker

Defaults de 1.28.0, según el [código](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/packages/worker/src/worker-options.ts):

| Opción | Default | Qué controla |
|---|---|---|
| `maxConcurrentWorkflowTaskExecutions` | 40 | Slots de Workflow Task |
| `maxConcurrentActivityTaskExecutions` | 100 | Slots de Activity |
| `maxConcurrentLocalActivityExecutions` | 100 | Slots de Local Activity |
| `maxConcurrentNexusTaskExecutions` | 100 | Slots de Nexus |
| `workflowTaskPollerBehavior`, `activityTaskPollerBehavior` | Máximo fijo de 10, sin pasar de los slots | Pollers. Acepta `autoscaling`, que empieza en 5 (entre 1 y 100) |
| `maxCachedWorkflows` | Según el heap | Cache de Workflows (sticky) |
| `workflowThreadPoolSize` | 1 con `reuseV8Context` | Threads del sandbox |
| `stickyQueueScheduleToStartTimeout` | 10 s | Espera en la sticky queue |
| `shutdownGraceTime` | **0** | Tiempo para terminar Activities al apagar. Configurarlo en producción |
| `maxActivitiesPerSecond` | Sin límite | Límite por Worker |
| `maxTaskQueueActivitiesPerSecond` | Sin límite | Límite para toda la Task Queue |
| `tuner` | No definido | Slots fijos, por recursos o a medida |

- No se pueden mezclar `tuner` y las opciones `maxConcurrent*` ([docs](https://docs.temporal.io/develop/worker-performance)).
- Temporal recomienda **slots fijos** para la mayoría de las cargas ([runtime tuning](https://docs.temporal.io/develop/worker-performance/runtime-tuning)) y **Poller Autoscaling** para la mayoría de los casos ([docs](https://docs.temporal.io/develop/worker-performance)). Son dos cosas distintas: slots es cuánto ejecutás, pollers es cuánto pedís.
- Desde 1.26, si no configurás pollers y el Server lo habilita, el Worker entra solo en autoscaling ([1.26.0](https://github.com/temporalio/sdk-typescript/releases/tag/v1.26.0)).
- **Antes de 1.27, `maxConcurrentWorkflowTaskPolls` y sus pares se aceptaban pero se ignoraban** ([1.27.0](https://github.com/temporalio/sdk-typescript/releases/tag/v1.27.0)). Desconfiar de consejos de tuning viejos.

### 4.8 Features recientes disponibles en TypeScript

| Feature | ¿En TS? | Madurez | API | Fuente |
|---|---|---|---|---|
| Worker Deployments | Sí, desde 1.12 | GA. Cambiar de versión al hacer Continue-As-New y el override de una sola vez siguen `@experimental` | `workerDeploymentOptions`, `setWorkflowOptions({ versioningBehavior })` | [docs](https://docs.temporal.io/develop/typescript/workers/run-worker-process), [código](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/packages/common/src/worker-deployments.ts) |
| Workflow Update | Sí | GA | `defineUpdate`, `executeUpdate`, `startUpdate` | [docs](https://docs.temporal.io/develop/typescript/workflows/message-passing) |
| Update-with-Start | Sí | GA | `executeUpdateWithStart`, `WithStartWorkflowOperation` (un solo uso). Exige `workflowIdConflictPolicy` | [docs](https://docs.temporal.io/develop/typescript/workflows/message-passing) |
| Nexus | Sí | Plataforma GA. El Temporal Operation Handler y otras APIs nuevas son Pre-release | `@temporalio/nexus`, `nexusServices` | [docs](https://docs.temporal.io/develop/typescript/nexus/feature-guide) |
| Standalone Nexus Operations | Sí, desde 1.20.2 | Public Preview | Ver guía | [docs](https://docs.temporal.io/develop/typescript/nexus/standalone-operations) |
| Priority y Fairness | Sí | GA. La API no lleva marca experimental | `priority: { priorityKey, fairnessKey, fairnessWeight }` | [código](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/packages/common/src/priority.ts) |
| Standalone Activities | Sí, desde 1.24.0, con CLI 1.9.1 | GA. Pausar, reanudar y cambiar opciones: experimental | `ActivityClient` | [docs](https://docs.temporal.io/develop/typescript/activities/standalone-activities), [código](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/packages/client/src/activity-client.ts) |
| Workflow Streams | Sí | Public Preview | `@temporalio/workflow-streams`. Importar `/workflow` en Workflows y `/client` afuera | [docs](https://docs.temporal.io/develop/typescript/workflows/workflow-streams) |
| External Storage | Sí | Public Preview, `@experimental` en código | Drivers S3 y GCS | [docs](https://docs.temporal.io/develop/typescript/best-practices/data-handling/external-storage) |
| Schedules | Sí | Sin marca experimental | `client.schedule` | [docs](https://docs.temporal.io/develop/typescript/workflows/schedules) |
| Poller Autoscaling | Sí | GA. Auto-enroll desde 1.26 | `PollerBehavior` | [1.26.0](https://github.com/temporalio/sdk-typescript/releases/tag/v1.26.0) |
| Eager Workflow Start | El código tiene `requestEagerStart` | La guía de performance no lista TS. Madurez en TS: **UNVERIFIED** | `requestEagerStart` | [código](https://github.com/temporalio/sdk-typescript/blob/v1.28.0/packages/client/src/workflow-options.ts), [patrón](https://docs.temporal.io/design-patterns/eager-workflow-start) |
| Serverless Workers | Sí | Public Preview (Lambda, Cloud Run) | `@temporalio/lambda-worker` | [docs](https://docs.temporal.io/develop/typescript/workers/serverless-workers) |

**Paquetes de IA renombrados en 1.28:** `@temporalio/ai-sdk` pasó a `@temporalio/vercel-ai-sdk` y `@temporalio/google-adk-agents` a `@temporalio/google-adk` ([1.28.0](https://github.com/temporalio/sdk-typescript/releases/tag/v1.28.0)).

---

## 5. Conceptos básicos y malentendidos

| Concepto | Definición corta | Malentendido común | Fuente |
|---|---|---|---|
| **Durable Execution** | El código sigue desde donde estaba aunque caiga el proceso o la máquina. | "Guarda una foto de la memoria". No: reconstruye el estado con el historial. | [workflows](https://docs.temporal.io/workflows) |
| **Temporal Service** | Server más bases de persistencia y Visibility. Guarda estado y reparte trabajo. | "Ejecuta mi código". No: lo ejecutan los Workers. | [service](https://docs.temporal.io/temporal-service) |
| **Workflow** | Código que define la secuencia de pasos. Definition es el código, Type el nombre, Execution una corrida. | "Es un DAG o un YAML". Es código común con restricciones. | [workflows](https://docs.temporal.io/workflows) |
| **Activity** | Función que hace una acción concreta, con efectos externos y reintentos automáticos. | "Se ejecuta exactamente una vez". Puede repetirse: tiene que ser idempotente. | [activities](https://docs.temporal.io/activities) |
| **Standalone Activity** | Activity iniciada sin Workflow. | "Toda Activity necesita un Workflow". Ya no. | [docs](https://docs.temporal.io/standalone-activity) |
| **Worker** | Proceso tuyo que pide Tasks y ejecuta Workflows y Activities. | "Un Worker por Workflow". Uno solo puede atender millones de ejecuciones abiertas. | [workers](https://docs.temporal.io/workers) |
| **Task Queue** | Cola liviana, creada bajo demanda, de la que leen los Workers. | "Enruta por tipo". No: todos los Workers de una cola deben registrar los mismos tipos. | [task queue](https://docs.temporal.io/task-queue) |
| **Event History** | Registro ordenado de todo lo ocurrido. Es la fuente de verdad. | "Es un log para mirar". Es lo que permite recuperar el estado, y tiene límites. | [events](https://docs.temporal.io/workflow-execution/event) |
| **Replay** | Volver a correr el código y comparar sus Commands con el historial. | "Repite las Activities". No: usa los resultados guardados. | [execution](https://docs.temporal.io/workflow-execution) |
| **Determinismo** | Con el mismo historial, el código emite los mismos Commands en el mismo orden. | "No puedo cambiar nada". Cambiar timeouts de una Activity es seguro. Reordenar pasos no. | [definition](https://docs.temporal.io/workflow-definition) |
| **Signal** | Mensaje asíncrono, sin respuesta. | "Confirma que se procesó". No. | [mensajes](https://docs.temporal.io/encyclopedia/workflow-message-passing) |
| **Query** | Lectura síncrona, no escribe historial. Sirve en Workflows cerrados. | "Puede cambiar estado". No debe. | [mensajes](https://docs.temporal.io/encyclopedia/workflow-message-passing) |
| **Update** | Escritura síncrona, con respuesta y validación previa opcional. | "Hay que combinar Signal y Query para esto". Era el truco viejo. | [mensajes](https://docs.temporal.io/encyclopedia/workflow-message-passing) |
| **Timer** | Espera durable guardada por el Service. | "Ocupa un Worker mientras espera". No. | [timers](https://docs.temporal.io/workflow-execution/timers-delays) |
| **Child Workflow** | Workflow iniciado por otro, con historial propio. | "Sirve para ordenar el código". La documentación lo desaconseja para eso. | [child](https://docs.temporal.io/child-workflows) |
| **Continue-As-New** | Cierra la corrida y abre otra con el mismo Workflow Id e historial vacío. | "Es un reinicio por error". Es la forma normal de vivir mucho tiempo. | [docs](https://docs.temporal.io/workflow-execution/continue-as-new) |
| **Namespace** | Unidad de aislamiento. El Workflow Id es único dentro de ella. | "Uno por microservicio". Se sugiere por caso de uso y entorno. | [docs](https://docs.temporal.io/namespaces) |
| **Sticky Execution** | Manda las Tasks al Worker que ya tiene el Workflow en memoria. | "Si ese Worker muere, se pierde". Otro hace replay. | [docs](https://docs.temporal.io/sticky-execution) |
| **Search Attribute** | Campo indexado para filtrar ejecuciones. | "Sirve para lógica de negocio". Puede tener retraso. | [docs](https://docs.temporal.io/search-attribute) |
| **Schedule** | Objeto propio que inicia Workflows de forma recurrente. | "Es un cron dentro del Workflow". Se pausa y edita aparte. Default si se solapan: `Skip`. | [docs](https://docs.temporal.io/schedule) |
| **Nexus** | Contrato para llamar operaciones de otro Namespace. | "Es un reemplazo de las Activities". No. | [docs](https://docs.temporal.io/nexus) |

---

## 6. Prácticas de producción

### 6.1 Determinismo y despliegue

- Cambio seguro: opciones o argumentos de una Activity, duración de un Timer (salvo hacia o desde 0), agregar un handler de Signal nunca recibido. Cambio inseguro: agregar, quitar o reordenar Commands ([definition](https://docs.temporal.io/workflow-definition)).
- Dos redes de seguridad: **replay en CI** y **Worker Versioning** ([safe deployments](https://docs.temporal.io/develop/safe-deployments)).
- En TypeScript, el ciclo de patching es `patched('id')`, después `deprecatePatch('id')` y al final se borra ([docs](https://docs.temporal.io/develop/typescript/workflows/versioning)).
- Si un Workflow hizo replay sin el marcador, `patched()` sigue devolviendo falso el resto de esa corrida. La rama más nueva va primero en el `if` ([patching](https://docs.temporal.io/patching)).
- Un error de no determinismo no cierra el Workflow por defecto: la Workflow Task falla y se reintenta hasta corregir el código ([troubleshooting](https://docs.temporal.io/troubleshooting/execution-failures)).

### 6.2 Los cuatro timeouts de Activity

Fuente: [detecting Activity failures](https://docs.temporal.io/encyclopedia/detecting-activity-failures).

| Timeout | Mide | Default | Consejo |
|---|---|---|---|
| **Start-To-Close** | Un intento | Si falta, usa Schedule-To-Close | **Ponerlo siempre**. Detecta Workers caídos |
| **Schedule-To-Close** | Todo, con reintentos | Infinito | Es el presupuesto total del negocio |
| **Schedule-To-Start** | Espera en la cola | Infinito | Rara vez. Mejor monitorear esa latencia |
| **Heartbeat** | Pausa máxima entre heartbeats | Desactivado | Para Activities largas |

Hay que definir al menos Start-To-Close o Schedule-To-Close.

### 6.3 Reintentos

- Política por defecto de Activities: espera inicial 1 s, coeficiente 2.0, máximo 100 veces la inicial, **intentos ilimitados** ([retry policies](https://docs.temporal.io/encyclopedia/retry-policies)).
- Los Workflows **no** tienen Retry Policy por defecto. En general no hay que agregarla.
- Para limitar, preferir Schedule-To-Close a un máximo de intentos.
- Errores de negocio definitivos: marcarlos como no reintentables. En TypeScript, `ApplicationFailure.nonRetryable()`. Los errores esperados pueden llevar categoría `BENIGN` para no ensuciar las métricas ([docs](https://docs.temporal.io/develop/typescript/activities/benign-exceptions)).

### 6.4 Heartbeats e idempotencia

- El heartbeat detecta cuelgues, guarda progreso para el próximo intento y **es el canal por el que llega la cancelación** ([docs](https://docs.temporal.io/encyclopedia/detecting-activity-failures)).
- El SDK agrupa los envíos: 80% del heartbeat timeout, 30 s por defecto y 60 s como máximo.
- El Server no detiene código vencido. El intento viejo puede solaparse con el nuevo.
- Caso clave para enseñar: la Activity cobra, el Worker muere antes de avisar, y la Activity se reintenta. Sin clave de idempotencia hay doble cobro ([idempotency](https://docs.temporal.io/activity-definition)).
- Activities chicas: un paso con efecto por Activity, balanceado contra el tamaño del historial.

### 6.5 Sagas

- Cada paso tiene una compensación, y ante un fallo se ejecutan en orden inverso ([patrón](https://docs.temporal.io/design-patterns/saga-pattern)).
- **Registrar la compensación antes del paso**, porque el paso pudo completarse a medias. Por eso la compensación debe ser idempotente y tolerar que no haya nada que deshacer.
- Si una compensación falla, registrar el error y seguir con las demás.

### 6.6 Límites exactos

Fuentes: [límites de ejecución](https://docs.temporal.io/workflow-execution/limits), [Cloud](https://docs.temporal.io/evaluate/cloud/limits), [self-hosted](https://docs.temporal.io/self-hosted-guide/defaults).

| Límite | Valor |
|---|---|
| Event History | Aviso: 10,240 Events o 10 MB. **Corte: 51,200 Events o 50 MB**, y termina la ejecución |
| Payload | Error: 2 MB. Aviso: 512 KB (self-hosted) |
| Mensaje gRPC | 4 MB |
| Activities, Child Workflows, Signals o cancelaciones pendientes | 2,000 de cada tipo. Recomendado: 500 o menos |
| Updates | 10 en curso, 2,000 por historial |
| Signals por ejecución (Cloud) | 10,000 |
| Nexus Operations en curso | 30 |
| Retención (Cloud) | 30 días por defecto |

- La documentación aconseja no pasar de unos pocos miles de Events. Usar la sugerencia de Continue-As-New del SDK en vez de un contador propio.
- Antes de Continue-As-New, esperar a que terminen los handlers de Signals y Updates ([mensajes TS](https://docs.temporal.io/develop/typescript/workflows/message-passing)).
- Pasar el límite gRPC **termina el Workflow en el acto**. Otros fallos de Workflow Task se reintentan ([troubleshooting](https://docs.temporal.io/troubleshooting/execution-failures)).
- Datos grandes: guardar una referencia, o usar External Storage. Su umbral por defecto es 256 KiB y **Temporal no borra esos objetos** ([docs](https://docs.temporal.io/external-storage)).

### 6.7 Separación de responsabilidades

| Pieza | Responsabilidad | No debe |
|---|---|---|
| **Workflow** | Decidir: orden, esperas, compensaciones, estado | Hacer I/O, leer configuración externa |
| **Activity** | Hacer: API, base de datos, archivos | Orquestar otras Activities |
| **Worker** | Registrar, conectar, dimensionar, apagar bien | Contener lógica de negocio |
| **Client (starter)** | Iniciar y mandar mensajes. Elegir un Workflow Id de negocio | Conocer la implementación |

Estructura sugerida en TypeScript (propuesta propia, no oficial): `workflows/`, `activities/`, `worker.ts`, `client.ts` y `shared/` con tipos y el nombre de la Task Queue.

- **Task Queues.** Nombre en una constante compartida: si Worker y Client difieren, no hay error, solo espera. Separar colas por tipo de carga. Al menos dos Workers por cola, en hosts distintos ([Worker best practices](https://docs.temporal.io/best-practices/worker)).
- **Namespaces.** Empezar con uno por caso de uso y entorno. Entre Namespaces, Nexus. Uno por cliente solo para pocos clientes grandes ([docs](https://docs.temporal.io/best-practices/managing-namespace)).
- **Parámetros.** Un solo objeto por Workflow o Activity, para agregar campos sin romper ([definition](https://docs.temporal.io/workflow-definition)).

### 6.8 Seguridad

- **Cifrado propio.** Un Payload Codec cifra en tu proceso, y el Service solo ve bytes cifrados. Corre fuera del sandbox ([codec](https://docs.temporal.io/payload-codec)).
- **Codec Server.** Permite ver los datos descifrados en la UI y el CLI sin entregar claves a Temporal. Usar HTTPS y autorización ([docs](https://docs.temporal.io/codec-server)).
- **Conexión.** En Cloud, API keys o mTLS. Temporal sugiere API keys si no hay infraestructura de certificados. Todo el tráfico va por TLS ([seguridad Cloud](https://docs.temporal.io/evaluate/cloud/security)).
- **Self-hosted.** Nada de esto viene activo: TLS y autorización se configuran ([docs](https://docs.temporal.io/self-hosted-guide/security)).
- **Lo que el codec no cubre.** Los Search Attributes se indexan en Visibility, así que no deben llevar datos sensibles ([docs](https://docs.temporal.io/search-attribute)).

### 6.9 Qué alertar

Empezar por cinco, según la [guía de alertas](https://docs.temporal.io/best-practices/worker-alerting):

| Alerta | Métrica | Umbral sugerido |
|---|---|---|
| Sin pollers | `temporal_num_pollers` | Llega a 0 por 5 min |
| No determinismo | `temporal_workflow_task_execution_failed`, `failure_reason=NonDeterminismError` | Cualquiera |
| Mensaje gRPC muy grande | La misma, `failure_reason=GrpcMessageTooLarge` | Cualquiera |
| Workers atrasados | `temporal_workflow_task_schedule_to_start_latency` | p99 mayor a 5 s por 5 min |
| Límite alcanzado | `temporal_request_failure`, `status_code=RESOURCE_EXHAUSTED` | Cualquiera, en operaciones de usuario |

- `worker_task_slots_available` en 0 también es crítica, pero solo sirve con slots fijos.
- Las alertas se encadenan: slots llenos, luego pollers en 0, luego latencia. Buscar la causa, no responder a cada una.
- El sufijo exacto de los nombres depende del exportador. Referencia: [SDK metrics](https://docs.temporal.io/references/sdk-metrics).

### 6.10 Antes de salir a producción

La [guía de pruebas](https://docs.temporal.io/best-practices/pre-production-testing) propone matar todos los Workers y volver a levantarlos, reiniciar una parte cada pocos minutos, y hacer carga hasta saturar los servicios de abajo. Buen material para lecciones prácticas.

---

## 7. Contradicciones con tutoriales viejos

| El tutorial dice | Hoy |
|---|---|
| Versionar con Build ID sets | Worker Deployments, GA. Lo viejo sale en Server 1.33 |
| Patching es la única forma de cambiar un Workflow | Worker Versioning es la opción por defecto |
| Toda Activity necesita un Workflow | Standalone Activities GA |
| Levantar local con Docker `auto-setup` | `temporal server start-dev` |
| Usar `tctl` | Usar `temporal` |
| Instalar Elasticsearch para "Advanced Visibility" | SQL alcanza: MySQL 8.0.17+ o PostgreSQL 12+ |
| `cronSchedule` para tareas periódicas | Schedules |
| Signal más Query para pedir y responder | Update y Update-with-Start |
| Child Workflow o Signal a otro Namespace | Nexus. Lo otro viene desactivado |
| Ajustar pollers a mano | Poller Autoscaling |
| `@temporalio/ai-sdk` | `@temporalio/vercel-ai-sdk` |

---

## 8. Fuentes que se contradicen

| Tema | Versión A | Versión B | Qué usar |
|---|---|---|---|
| Retiro del versioning viejo | Notas 1.31: en 1.32 | Notas 1.32: en 1.33 | 1.33 |
| Standalone Nexus Operations | Notas 1.32: Pre-release | [Docs](https://docs.temporal.io/standalone-nexus-operation): Public Preview | Public Preview |
| Standalone Activity desde Nexus | [Una página](https://docs.temporal.io/standalone-activity): no soportado | [Otra](https://docs.temporal.io/nexus/standalone-activity): Pre-release | Tratar como Pre-release |
| Auto-enroll de pollers en TS | [Docs](https://docs.temporal.io/develop/worker-performance/configuration): no disponible | [Notas TS 1.26](https://github.com/temporalio/sdk-typescript/releases/tag/v1.26.0): disponible | Disponible |
| Pollers por defecto en TS | [Referencia](https://docs.temporal.io/develop/worker-tuning-reference): 10 | Código 1.28: 5 | 5 |
| Namespaces en Cloud | [Comparativa](https://docs.temporal.io/evaluate/features/cloud-vs-self-hosted-features): hasta 100 | [Límites](https://docs.temporal.io/evaluate/cloud/limits): 10, sube solo | Citar límites |
| Retención en Cloud | Comparativa: 30 a 90 días | Límites: 1 a 90 | Citar límites |

---

## 9. Sin verificar (UNVERIFIED)

1. Etapa actual del autotuning de slots por recursos. Lo último publicado es Public Preview, de noviembre de 2024.
2. Madurez de Eager Workflow Start en TypeScript. El código lo tiene, la guía de performance no lo lista.
3. Compatibilidad con Node 26. No figura en el soporte oficial.
4. Uso con Vitest. No encontré guía oficial.
5. Brechas reales de PHP, Ruby y Rust.
6. Motivo por el que no existe el release v1.30.0.
7. No ejecuté código: las APIs salen de la documentación y del código fuente de 1.28.0. **Cada ejemplo del sitio debe compilarse y probarse contra esa versión.**

---

## 10. Sugerencias para el sitio

- Mostrar "verificado con SDK 1.28.0 y Server 1.32.3" en cada lección. Las versiones cambian seguido.
- Etiquetar Public Preview y Pre-release de forma visible.
- Temas con mejor potencial visual: replay contra el historial, los cuatro timeouts en una línea de tiempo, saga con compensaciones, Pinned vs Auto-Upgrade.
- Temporal ya publica demos interactivas, como el [simulador de reintentos](https://docs.temporal.io/demos/activity-retry-simulator) y el de [tuning de Workers](https://docs.temporal.io/demos/worker-tuning-simulator). Sirven de referencia, y conviene diferenciarse.
