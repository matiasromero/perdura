# Schedules: un cron que se puede operar

El proyecto de la lección 3.4 de [Perdura](../../README.md): un Schedule que inicia el reporte del taller cada mañana a las 6:00, hora de Buenos Aires, y un experimento con las Overlap Policies, a escala: un minuto dura un segundo.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node worker.ts
```

Creá el Schedule `nightly-report`:

```bash
node client.ts
```

```bash
temporal schedule describe -s nightly-report
```

El experimento crea un Schedule que inicia un reporte cada 10 segundos, cuatro veces. El primero tarda 25 segundos y los demás 3. Recibe la Overlap Policy (`SKIP`, `BUFFER_ONE`, `BUFFER_ALL`, `ALLOW_ALL`, `CANCEL_OTHER` o `TERMINATE_OTHER`), espera al minuto siguiente y tarda hasta dos minutos. Al final muestra cuándo debía empezar cada reporte, cuándo empezó y cuándo se cerró:

```bash
node overlap.ts BUFFER_ONE
```

Operá el Schedule sin tocar el código:

```bash
temporal schedule trigger -s nightly-report
```

```bash
temporal schedule toggle -s nightly-report --pause --reason "Migrating the database"
```

```bash
temporal schedule backfill -s nightly-report \
  --start-time 2026-12-01T00:00:00Z --end-time 2026-12-03T23:59:59Z \
  --overlap-policy AllowAll
```
