# Namespaces, Task Queues y responsables

El proyecto de la lección 6.1 de [Perdura](../../README.md): la misma `repair-17` abierta en dos Namespaces, y un Workflow cuyas Activities van a dos colas, cada una con su Worker.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal. El servidor arranca con los dos Namespaces del ejemplo:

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

La segunda queda abierta: en `workshop-dev`, ningún Worker pregunta en `repairs`. Comprobalo con:

```bash
temporal workflow list --namespace workshop-dev
```

Si detenés `parts-worker.ts` e iniciás la reparación 18, queda esperando `orderPart` hasta que vuelvas a iniciar ese Worker:

```bash
temporal workflow describe --workflow-id repair-18 --namespace workshop-prd
```
