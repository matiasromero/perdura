# Reintentar o rendirse

El proyecto de la lección 2.3 de [Perdura](../../README.md): un proveedor que falla, una Activity que reintenta con su propio bucle y otra que deja los reintentos a la Retry Policy del servicio.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node worker.ts
```

El Client recibe el modelo y, si quieres, el Workflow. Con `x200`, el proveedor responde 503 a los cinco primeros intentos:

```bash
node client.ts x200
```

Mientras reintenta, mira la Activity pendiente:

```bash
temporal workflow describe -w repairWorkflow-x200
```

Con `x2000`, un modelo que no existe, hay un solo intento:

```bash
node client.ts x2000
```

La misma reparación, con el bucle escrito a mano:

```bash
node client.ts x200 byHandWorkflow
```
