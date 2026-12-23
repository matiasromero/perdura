# Signal, Query y Update

El proyecto de la lección 3.2 de [Perdura](../../README.md): la reparación 17 espera la respuesta del cliente y recibe tres mensajes. El mostrador mira cómo va con una Query, el cliente aprueba el presupuesto con un Update y el proveedor pasa el número de seguimiento con una Signal. Muestra qué recibe quien envía cada mensaje, qué queda en el historial y qué pasa cuando no hay ningún Worker.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node worker.ts
```

El Client recibe un comando: `start` inicia `repair-17`, `status` envía la Query, `approve` el Update y `shipped` la Signal.

```bash
node client.ts start
```

```bash
node client.ts status
```

```bash
node client.ts approve
```

```bash
node client.ts shipped
```

Para ver qué quedó en el historial:

```bash
temporal workflow show -w repair-17
```

Para probar sin Worker, iniciá otra vez `repair-17` cuando la anterior haya terminado y enviá `shipped`: la Signal queda guardada y la reparación sigue esperando la respuesta. Después detené el Worker con `Ctrl+C` y enviá los tres mensajes. La Query falla (en una prueba, a los 30 segundos), la Signal queda guardada y el Update espera hasta que vuelvas a iniciar el Worker.
