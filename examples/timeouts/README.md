# Los timeouts responden preguntas distintas

El proyecto de la lección 2.2 de [Perdura](../../README.md): una Activity que pide un repuesto, con un Worker que muere, un proveedor lento y un proveedor caído, para ver qué timeout vence en cada caso y qué recibe el Workflow.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node worker.ts
```

El Client recibe el equipo. Con `phone`, el Worker muere 3 segundos después de empezar el primer intento: vuelve a iniciarlo con `node worker.ts` antes del segundo 11 y mira cuándo empieza el segundo intento.

```bash
node client.ts phone
```

Con `laptop`, el proveedor tarda 20 segundos en el primer intento, más que `startToCloseTimeout`. En la terminal del Worker, el primer intento termina después del segundo.

```bash
node client.ts laptop
```

Con `console`, el proveedor falla en cada intento. El Client muestra lo que recibió el Workflow cuando el servicio dejó de reintentar, cerca de un minuto después.

```bash
node client.ts console
```
