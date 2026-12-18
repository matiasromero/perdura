# Signal, Query y Update

El proyecto de la lección 3.2 de [Perdura](../../README.md): la reparación 17 espera la respuesta del cliente y recibe tres mensajes. El mostrador la consulta con una Query, el cliente la aprueba con un Update y el proveedor avisa el envío del repuesto con una Signal. Muestra qué recibe cada remitente, qué queda en el historial y qué pasa cuando no hay ningún Worker.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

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

Para probar sin Worker, inicia otra vez `repair-17` cuando la anterior haya terminado y envía `shipped`: la Signal se guarda y la reparación sigue esperando la respuesta. Después detén el Worker con `Ctrl+C` y envía los tres mensajes. La Query falla (en una prueba, a los 30 segundos), la Signal se guarda y el Update espera hasta que vuelvas a iniciar el Worker.
