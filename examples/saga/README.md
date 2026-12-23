# Saga: deshacer en orden

El proyecto de la lección 2.6 de [Perdura](../../README.md): una reparación que reserva el repuesto, agenda al técnico y cobra, y que deshace esos pasos del último al primero cuando el banco rechaza la tarjeta.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node supplier.ts
```

```bash
node worker.ts
```

```bash
node client.ts
```

`supplier.ts` es el proveedor de repuestos, en `http://localhost:4343` (`SUPPLIER_PORT` cambia el puerto). Guarda las reservas en memoria, así que reiniciarlo las borra. Si le piden liberar una reserva que no tiene, responde 404 y recuerda la clave. Una reserva con una clave ya liberada se rechaza con 409, así que reinicia el proveedor antes de repetir una reparación. Con `CUT=after` guarda cada reserva y corta la conexión antes de responder:

```bash
CUT=after node supplier.ts
```

Las reservas que tiene el proveedor:

```bash
curl localhost:4343/reservations
```

`client.ts` inicia `repairWorkflow`, que anota cada compensación antes de su paso. La misma reparación, con cada compensación anotada después de su paso:

```bash
node client.ts registerAfterWorkflow
```

El técnico, el mensajero y el banco no existen: sus Activities solo escriben en la terminal del Worker. El banco rechaza todas las tarjetas.

Para ver en qué orden se ejecutaron las Activities de la última reparación:

```bash
temporal workflow show -w repair-17 --detailed | grep ^activityType
```

El simulador de la lección muestra tres reparaciones grabadas: sus historiales, de `src/content/histories/saga/`, y lo que escribió `supplier.ts` en cada una, una línea por pedido, en `src/simulator/histories/supplier.json`. Si cambia el Workflow o el proveedor, hay que grabar de nuevo los dos.
