# El Workflow decide, la Activity actúa

El proyecto de la lección 1.2 de [Perdura](../../README.md): la misma reparación escrita de dos formas, para ver qué se repite cuando falla un paso.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node worker.ts
```

El Client recibe el nombre del Workflow y, si quieres, el equipo. Compara en la terminal del Worker cuántas veces aparece `orderPart`:

```bash
node client.ts oneStepWorkflow
```

```bash
node client.ts repairWorkflow
```
