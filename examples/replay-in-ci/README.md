# Replay en CI

El proyecto de la lección 4.2 de [Perdura](../../README.md): un script que ejecuta el código nuevo de `repairWorkflow` contra historiales guardados, y falla si alguno no coincide.

Requiere Node 24. Instala las dependencias con `npm install`. `replay.ts` no necesita servidor: prueba `workflows.ts` contra los historiales de `histories/` y termina con código 1 si alguno falla.

```bash
node replay.ts
```

`repair-17` espera la aprobación del cliente. `repair-18` ya terminó: se aprobó, se pidió el repuesto y se cobró.

Los tests, el Worker y `replay-open.ts` necesitan el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli) y un servidor local. Ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
npm test
```

Para guardar un historial nuevo, inicia el Worker, inicia una reparación y aprueba o no su presupuesto:

```bash
node worker.ts
```

```bash
node client.ts 19
temporal workflow signal --workflow-id repair-19 --name approve
temporal workflow show --workflow-id repair-19 --output json > histories/repair-19.json
```

El archivo guarda los datos de la reparación, el nombre de tu máquina y tu usuario. Los de `histories/` se guardaron así, con el nombre de la máquina reemplazado por `workshop` y el usuario por `user`.

`replay-open.ts` prueba el código contra las reparaciones abiertas del servidor, sin guardarlas:

```bash
node replay-open.ts
```
