# Volver de un mal despliegue

El proyecto de la lección 4.5 de [Perdura](../../README.md): un despliegue que deja una reparación trabada y otra con el precio en centavos, y cómo se recupera cada una.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

```bash
temporal server start-dev
```

El Worker recibe la versión del código. La 1.0 usa `workflows-1.0.ts` y `activities.ts`. La 2.0 es el despliegue malo: `workflows-2.0.ts` cobra antes de pedir el repuesto, y `activities-2.0.ts` devuelve el precio en centavos.

```bash
node worker.ts 1.0
node worker.ts 2.0
```

El Client inicia una reparación, que espera la Signal `approve` y después la Signal `partArrived`:

```bash
node client.ts 17
temporal workflow signal --workflow-id repair-17 --name approve
temporal workflow signal --workflow-id repair-17 --name partArrived
```

Un Reset rehace una reparación desde su primer turno del Worker:

```bash
temporal workflow reset --workflow-id repair-18 \
  --type FirstWorkflowTask --reason "price in cents"
```
