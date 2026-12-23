# Workflows sin final

El proyecto de la lección 3.6 de [Perdura](../../README.md): la ficha de un equipo, un Workflow que no termina nunca y pasa a una ejecución nueva con Continue-As-New.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal.

El servidor sugiere el cambio de ejecución a los 4.096 Events. Con este umbral lo sugiere a los 30, y el cambio se ve en segundos:

```bash
temporal server start-dev \
  --dynamic-config-value \
  limit.historyCount.suggestContinueAsNew=30
```

```bash
node worker.ts
```

```bash
node client.ts
```

El Client abre `device-17` para Ana, la pasa a Bruno, envía 15 visitas y muestra la ficha: `{ owner: 'Bruno', visits: 15 }`. Para ver las dos ejecuciones de `device-17`:

```bash
temporal workflow list
```

Si borrás `await condition(allHandlersFinished);` de `workflows.ts`, reiniciás el Worker y ejecutás `node client.ts 18`, la ficha de `device-18` termina con `owner: 'Ana'`, aunque el Worker envió el mensaje a Bruno.
