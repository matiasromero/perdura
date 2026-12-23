# Las primeras cinco alertas

El proyecto de la lección 5.3 de [Perdura](../../README.md): un Worker que expone sus métricas para Prometheus, y tres formas de detener reparaciones sin gastar CPU.

Requiere Node 24, el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli) y `curl`. Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

```bash
temporal server start-dev
```

El Worker expone sus métricas en `http://localhost:9464/metrics`. Para usar otro puerto, definí `METRICS_PORT`. Tiene 2 slots de Activity, y cada presupuesto tarda 30 segundos.

```bash
node worker.ts
```

Iniciá las reparaciones que quieras, por número. Cada una pide su presupuesto y espera la aprobación del cliente:

```bash
node client.ts 17
```

Mirá los pollers y los slots libres:

```bash
curl -s localhost:9464/metrics | grep -E 'pollers|slots_available'
```

Para dejar una reparación trabada, detené el Worker, poné la línea de `orderPart` antes de la de `createQuote` en `workflows.ts`, volvé a iniciarlo y aprobá la reparación. El segundo comando muestra `NonDeterminismError`:

```bash
temporal workflow signal --workflow-id repair-17 --name approve
```

```bash
curl -s localhost:9464/metrics | grep execution_failed
```

Para ocupar todos los slots, deshacé el cambio y reiniciá el Worker. Iniciá tres reparaciones a la vez con `node client.ts 18 19 20`, y repetí el primer `curl` antes de 30 segundos.

Para ver qué sabe el servicio cuando no hay Workers, detené el Worker y ejecutá:

```bash
temporal task-queue describe --task-queue repairs
```
