# Paralelo primero, Child Workflow después

El proyecto de la lección 3.5 de [Perdura](../../README.md): doce notebooks diagnosticadas de tres formas, una por una, con Activities en paralelo y con un Child Workflow por notebook.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node worker.ts
```

```bash
node client.ts oneByOne
```

```bash
node client.ts allAtOnce
```

```bash
node client.ts oneChildEach
```

Cada una muestra cuánto tardó y cuántos Events dejó el padre y, si los tiene, sus hijos. Para cerrar a la fuerza el padre (Terminate) en el segundo 1 y ver qué pasa con lo que estaba en curso:

```bash
node client.ts oneChildEach terminate
```

La lección muestra el historial de un hijo, grabado con [`record-history.ts`](../record-history.ts). Después de `node client.ts oneChildEach`, desde la raíz del repositorio:

```bash
node examples/record-history.ts diagnosis-laptop-7 child-workflows/diagnosis-laptop-7
```
