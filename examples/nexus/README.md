# Nexus: contratos entre equipos

El proyecto de la lección 6.2 de [Perdura](../../README.md): Reparaciones, en `workshop-prd`, reserva una pantalla con la operación Nexus `reservePart`, que Repuestos ofrece desde `parts-prd`. Al lado está la versión anterior, que iniciaba el Workflow de Repuestos como Child Workflow, por su nombre.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal. El servidor arranca con los Namespaces de los dos equipos:

```bash
temporal server start-dev --namespace workshop-prd --namespace parts-prd
```

El Endpoint `parts` lleva las llamadas a la cola `parts` de `parts-prd`. Sin él, `repair-17` queda abierta y el Worker de Reparaciones escribe `endpoint "parts" not found`:

```bash
temporal operator nexus endpoint create --name parts --target-namespace parts-prd --target-task-queue parts
```

El Worker de Repuestos pregunta en `parts`, en `parts-prd`. Tiene el Workflow `reservePartWorkflow` y el handler de la operación:

```bash
node parts-worker.ts
```

El de Reparaciones pregunta en `repairs`, en `workshop-prd`:

```bash
node worker.ts
```

El Client recibe el Workflow y el número de reparación. Este muestra `repair-17: { reservationId: 'hold-repair-17' }`:

```bash
node client.ts repairWorkflow 17
```

El historial de `repair-17` tiene la operación, y el de Repuestos, el Workflow:

```bash
temporal workflow show --workflow-id repair-17 --namespace workshop-prd
```

```bash
temporal workflow list --namespace parts-prd
```

`repairWithChild` es la versión con Child Workflow. Un hijo se crea en el Namespace de su padre, así que necesita otro Worker de Repuestos en `workshop-prd`:

```bash
node parts-worker.ts workshop-prd
```

```bash
node client.ts repairWithChild 18
```

Para ver el cambio de nombre, reemplazá `reservePartWorkflow` por `holdPartWorkflow` en `parts-workflows.ts` y `parts-handler.ts`, los archivos de Repuestos, y reiniciá los dos Workers de Repuestos. `node client.ts repairWorkflow 19` termina igual. `node client.ts repairWithChild 20` queda esperando, y el Worker de Repuestos en `workshop-prd` escribe `Failed to initialize workflow of type 'reservePartWorkflow'`. Detené ese Client con Ctrl+C.
