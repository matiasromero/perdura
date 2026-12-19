# Worker Versioning

El proyecto de la lección 4.4 de [Perdura](../../README.md): dos versiones del Worker encendidas a la vez, y el servicio decide cuál atiende cada reparación. La 2.0 agrega `inspectSafety` antes de `repairDevice`, sin `patched`.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

El Worker recibe la versión, que elige el archivo `workflows-<versión>.ts` y es su Build ID en el Worker Deployment `workshop`. Por defecto declara `PINNED`; con `auto`, `AUTO_UPGRADE`:

```bash
node worker.ts 1.0
node worker.ts 2.0
node worker.ts 1.0 auto
```

Una versión recibe reparaciones nuevas cuando es la Current Version. Hasta que elijas una, las reparaciones nuevas esperan:

```bash
temporal worker deployment set-current-version \
  --deployment-name workshop --build-id 1.0 --yes
temporal worker deployment describe-version \
  --deployment-name workshop --build-id 1.0
```

El Client inicia una reparación, que espera la Signal `approve` y después la Signal `pickUp`:

```bash
node client.ts 17
temporal workflow signal --workflow-id repair-17 --name approve
temporal workflow signal --workflow-id repair-17 --name pickUp
temporal workflow describe -w repair-17
```
