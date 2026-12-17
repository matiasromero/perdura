# Replay y determinismo

El proyecto de la lección 2.1 de [Perdura](../../README.md): una reparación abierta, y cambios de código que puede o no soportar.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node worker.ts
```

```bash
node client.ts
```

El Client inicia `repair-17`, que queda esperando 3 días. Cambia `workflows.ts` y comprueba si esa reparación lo soporta, sin esperar:

```bash
node replay.ts
```

En `changes/` están los tres cambios que muestra el simulador. `record.ts` graba sus historiales, con la espera acortada por `short-timers.ts`. Se ejecuta con `node record.ts` y tarda cerca de un minuto.
