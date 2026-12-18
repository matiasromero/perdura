# Las primeras cinco alertas

El proyecto de la lección 5.3 de [Perdura](../../README.md): un Worker que publica sus métricas para Prometheus, y tres formas de detener reparaciones sin gastar CPU.

Requiere Node 24, el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli) y `curl`. Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

El Worker publica sus métricas en `http://localhost:9464/metrics`. Para usar otro puerto, define `METRICS_PORT`. Tiene 2 slots de Activity, y cada presupuesto tarda 30 segundos.

```bash
node worker.ts
```

Inicia las reparaciones que le pases. Cada una pide su presupuesto y espera la aprobación del cliente:

```bash
node client.ts 17
```

Mira los pollers y los slots libres:

```bash
curl -s localhost:9464/metrics | grep -E 'pollers|slots_available'
```

Para atascar una reparación, detén el Worker, pon la línea de `orderPart` antes de la de `createQuote` en `workflows.ts`, inicia el Worker y aprueba la reparación:

```bash
temporal workflow signal --workflow-id repair-17 --name approve
```

```bash
curl -s localhost:9464/metrics | grep execution_failed
```

Para llenar los slots, deshaz el cambio, reinicia el Worker e inicia tres reparaciones a la vez con `node client.ts 18 19 20` y repite el primer `curl` antes de 30 segundos. Para ver qué sabe el servicio cuando no hay Workers, detén el Worker y ejecuta:

```bash
temporal task-queue describe --task-queue repairs
```
