# Cancelar no es cerrar a la fuerza

El proyecto de la lección 3.3 de [Perdura](../../README.md): la reparación 17 reserva el repuesto con el proveedor y espera 3 días a que llegue. Muestra qué pasa con la reserva cuando la ejecución se cancela y el código atiende la solicitud, cuando se cancela sin código que la atienda, y cuando se cierra a la fuerza (Terminate).

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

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

Para cerrarla a la fuerza, iniciá otra vez `repair-17` y usá el CLI:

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
