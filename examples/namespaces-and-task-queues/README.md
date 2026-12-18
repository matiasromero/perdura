# Namespaces, Task Queues y responsables

El proyecto de la lección 6.1 de [Perdura](../../README.md): la misma `repair-17` abierta en dos Namespaces, y un Workflow cuyas Activities van a dos colas, cada una con su Worker.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal. El servidor arranca con los dos Namespaces del ejemplo:

```bash
temporal server start-dev --namespace workshop-prd --namespace workshop-dev
```

El Worker de Reparaciones pregunta en `repairs`, en `workshop-prd`:

```bash
node worker.ts
```

El de Repuestos pregunta en `parts`, en el mismo Namespace:

```bash
node parts-worker.ts
```

El Client recibe el Namespace y el número de reparación:

```bash
node client.ts workshop-prd 17
```

```bash
node client.ts workshop-dev 17
```

La segunda queda abierta: en `workshop-dev`, ningún Worker pregunta en `repairs`. Compruébalo con:

```bash
temporal workflow list --namespace workshop-dev
```

Si detienes `parts-worker.ts` e inicias otra reparación, queda esperando `orderPart` hasta que lo vuelvas a encender:

```bash
temporal workflow describe --workflow-id repair-18 --namespace workshop-prd
```
