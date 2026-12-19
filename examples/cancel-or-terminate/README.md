# Cancelar no es terminar

El proyecto de la lección 3.3 de [Perdura](../../README.md): la reparación 17 reserva el repuesto con el proveedor y espera 3 días a que llegue. Muestra qué pasa con la reserva cuando la ejecución se cancela y el código la atiende, cuando se cancela sin código que la atienda, y cuando se termina.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node worker.ts
```

El Client recibe un comando: `start` inicia `repair-17` (con `repairWorkflow`, o con el Workflow que nombres) y `cancel` pide cancelarla. El Worker muestra `reservePart 17` y, si el código libera el repuesto, `releasePart 17`.

```bash
node client.ts start
```

```bash
node client.ts cancel
```

Para terminarla, inicia otra vez `repair-17` y usa el CLI:

```bash
node client.ts start
```

```bash
temporal workflow terminate -w repair-17 --reason "customer took the device back"
```

Para cancelar una reparación sin código de limpieza:

```bash
node client.ts start repairWithoutCleanup
```

```bash
node client.ts cancel
```

Para ver cómo cerró cada ejecución:

```bash
temporal workflow list
```
