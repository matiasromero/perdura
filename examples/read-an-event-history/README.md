# Leer un Event History

El proyecto de la lección 1.3 de [Perdura](../../README.md): cuatro reparaciones con el mismo Workflow y cuatro historiales distintos.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node worker.ts
```

```bash
node client.ts
```

El Client inicia `repair-laptop`, `repair-phone`, `repair-tablet` y `repair-console`. Lee sus historiales con `temporal workflow show --workflow-id repair-phone`.

`record.ts` guarda los historiales que muestra la lección. Se ejecuta con `node record.ts`, unos segundos después de `client.ts`.
