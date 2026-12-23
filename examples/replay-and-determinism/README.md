# Replay y determinismo

El proyecto de la lección 2.1 de [Perdura](../../README.md): una reparación abierta, y cambios de código que la dejan seguir o la traban.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node worker.ts
```

```bash
node client.ts
```

El Client inicia `repair-17`, que queda esperando 3 días. Cambiá `workflows.ts` y comprobá, sin esperar, si esa reparación puede seguir:

```bash
node replay.ts
```

En `changes/` están los tres cambios que muestra el simulador. `record.ts` graba sus historiales, con la espera acortada por `short-timers.ts`. Se ejecuta con `node record.ts` y tarda alrededor de un minuto.
