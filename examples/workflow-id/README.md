# Workflow Id: el nombre de cada caso

El proyecto de la lección 1.4 de [Perdura](../../README.md): la misma reparación iniciada dos veces, con un Workflow Id del negocio y con un UUID.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
node worker.ts
```

```bash
node client.ts
```

`client.ts` inicia `repair-17`, que queda esperando 3 días. Ejecutalo otra vez: termina con `WorkflowExecutionAlreadyStartedError`, porque `repair-17` sigue abierta.

`uuid-client.ts` inicia la misma reparación con un UUID nuevo cada vez. Ejecutalo dos veces y el Worker envía dos presupuestos:

```bash
node uuid-client.ts
```

Para cambiar qué pasa con el segundo inicio, agregá `workflowIdConflictPolicy: 'USE_EXISTING'` o `'TERMINATE_EXISTING'` debajo de `workflowId`, en `client.ts`.
