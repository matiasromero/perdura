# Saga: deshacer en orden

El proyecto de la lección 2.6 de [Perdura](../../README.md): una reparación que reserva el repuesto, agenda la visita del técnico y cobra, y que deshace esos pasos del último al primero cuando el sistema de pagos rechaza la tarjeta.

Necesitás Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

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

`supplier.ts` es el proveedor de repuestos, en `http://localhost:4343` (`SUPPLIER_PORT` cambia el puerto). Guarda las reservas en memoria, así que reiniciarlo las borra. Si le piden liberar una reserva que no tiene, responde 404 y anota su clave de idempotencia como liberada. Con una clave liberada no se puede volver a reservar: responde 409. Por eso, reiniciá el proveedor antes de repetir una reparación. Con `CUT=after` guarda cada reserva y corta la conexión antes de responder:

```bash
CUT=after node supplier.ts
```

Para ver las reservas que tiene el proveedor:

```bash
curl localhost:4343/reservations
```

`client.ts` inicia `repairWorkflow`, que anota cada compensación antes de su paso. Para iniciar la misma reparación con cada compensación anotada después de su paso:

```bash
node client.ts registerAfterWorkflow
```

El técnico, el cadete y el sistema de pagos no existen: sus Activities solo escriben en la terminal del Worker. El sistema de pagos rechaza todas las tarjetas.

Para ver en qué orden se ejecutaron las Activities de la última reparación:

```bash
temporal workflow show -w repair-17 --detailed | grep ^activityType
```

El simulador de la lección muestra tres reparaciones grabadas: sus historiales, de `src/content/histories/saga/`, y lo que contesta `supplier.ts` a los pedidos de cada una, uno por línea, en `src/simulator/histories/supplier.json`. Esas respuestas salieron de repetirle al proveedor los pedidos de cada historial, en el mismo orden y con los mismos intentos. Si cambia el Workflow o el proveedor, hay que actualizar los dos.
