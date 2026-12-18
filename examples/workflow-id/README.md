# Workflow Id: la identidad del proceso

El proyecto de la lección 1.4 de [Perdura](../../README.md): la misma reparación iniciada dos veces, con un Workflow Id de negocio y con un UUID.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node worker.ts
```

```bash
node client.ts
```

`client.ts` inicia `repair-17`, que queda esperando 3 días. Ejecútalo otra vez: termina con `WorkflowExecutionAlreadyStartedError`, porque `repair-17` sigue abierta.

`uuid-client.ts` inicia la misma reparación con un UUID nuevo en cada ejecución. Ejecútalo dos veces y el Worker envía dos presupuestos:

```bash
node uuid-client.ts
```

Para cambiar qué pasa con el segundo inicio, agrega `workflowIdConflictPolicy: 'USE_EXISTING'` o `'TERMINATE_EXISTING'` debajo de `workflowId`, en `client.ts`.
