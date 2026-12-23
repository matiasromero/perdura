# Patching: dos caminos en un código

El proyecto de la lección 4.3 de [Perdura](../../README.md): un paso nuevo, la revisión de seguridad, desplegado con `patched` mientras hay reparaciones abiertas.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

```bash
temporal server start-dev
```

El Worker ejecuta `workflows.ts`, el código con `patched`, o la versión que le indiques:

```bash
node worker.ts versions/before.ts
```

```bash
node worker.ts
```

El Client inicia una reparación, que espera la Signal `approve` y después la Signal `pickUp`:

```bash
node client.ts 17
temporal workflow signal --workflow-id repair-17 --name approve
temporal workflow signal --workflow-id repair-17 --name pickUp
```

En `versions/` están las etapas del cambio: `before.ts`, sin la revisión; `deprecated.ts`, con `deprecatePatch`; y `final.ts`, sin patch. `workflows.ts` es la primera etapa. `replay.ts` prueba una de ellas contra todas las reparaciones del servidor, abiertas y cerradas:

```bash
node replay.ts versions/final.ts
```
