# Dormir tres días

El proyecto de la lección 3.1 de [Perdura](../../README.md): un presupuesto con un recordatorio cuando se cumple el primer día y un vencimiento cuando se cumple el tercero, escrito con dos `sleep`. Muestra que el Timer se dispara en el servicio aunque no haya Workers, y que el código sigue cuando vuelve uno.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node worker.ts
```

El Client inicia `quote-17`. Recibe las dos esperas, para probar con segundos en lugar de días (sin ellas, son `1 day` y `2 days`):

```bash
node client.ts 30s 60s
```

Detené el Worker en cuanto muestre `createQuote` y volvé a iniciarlo cuando haya pasado un minuto. Las horas de cada Event están en:

```bash
temporal workflow show -w quote-17
```

`cron.ts` es la misma lógica sin Temporal, para comparar: un cron que busca en una tabla `quotes` de SQLite cada 10 minutos. La lección no lo ejecuta.
