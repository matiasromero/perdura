# Volumen sin saturar a nadie

El proyecto de la lección 6.3 de [Perdura](../../README.md): la sucursal Norte carga 60 reparaciones y, un segundo después, Sur y Centro cargan 3 cada una, en una cola con un Worker de un solo slot. Comparas en qué orden salen sin controles, con Fairness por sucursal, con Priority para una reparación urgente y con un límite por segundo.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal.

Inicia el servidor con Fairness activado y la cola en una sola partición, para que el orden se vea con pocas tareas:

```bash
temporal server start-dev \
  --dynamic-config-value matching.enableFairness=true \
  --dynamic-config-value matching.numTaskqueueReadPartitions=1 \
  --dynamic-config-value matching.numTaskqueueWritePartitions=1
```

Inicia un Worker con 1 slot de Activity:

```bash
node worker.ts
```

Inicia las 66 reparaciones sin controles. Muestra cuándo terminó cada sucursal: Sur y Centro, después de Norte, cerca de los 13 segundos:

```bash
node client.ts
```

Repite con Fairness por sucursal (Sur y Centro terminan cerca de los 3 segundos) y con Priority 1 para `sur-1`:

```bash
node client.ts fairness
```

```bash
node client.ts priority
```

Pon un límite de 2 tareas por segundo en la cola y repite `node client.ts`: tarda cerca de 30 segundos, en el mismo orden. Después, quítalo:

```bash
temporal task-queue config set --task-queue repairs \
  --task-queue-type activity --queue-rps-limit 2
```

```bash
temporal task-queue config set --task-queue repairs \
  --task-queue-type activity --queue-rps-limit default
```

Para ver que el límite cuenta inicios y no pedidos en curso, cambia `setTimeout(200)` por `setTimeout(3000)` en `activities.ts`, inicia el Worker con `node worker.ts 10`, pon el límite de 2 y ejecuta `node client.ts`: pasados los primeros segundos, el Worker muestra casi siempre 6 o 7 pedidos a la vez en el proveedor (`6 at the supplier`, `7 at the supplier`).
