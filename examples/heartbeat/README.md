# Heartbeat: trabajo largo con señales de vida

El proyecto de la lección 2.5 de [Perdura](../../README.md): una Activity que copia los datos de una laptop en 60 bloques de un segundo y envía un Heartbeat con el último bloque copiado. El Worker muere después del bloque 48, y otro Worker sigue la copia desde el último bloque que llegó al servicio.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

Inicia dos Workers, cada uno en su terminal. Cuando uno muere, el otro toma la copia:

```bash
node worker.ts
```

```bash
node worker.ts
```

El Client inicia la copia y muestra el resultado cuando termina:

```bash
node client.ts
```

Para comparar, cambia `heartbeat(block)` por `heartbeat()` en `activities.ts`, reinicia los dos Workers y vuelve a ejecutar el Client: la copia sigue igual de pronto, pero desde el bloque 0.
