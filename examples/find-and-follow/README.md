# Encontrar y seguir una ejecución

El proyecto de la lección 5.4 de [Perdura](../../README.md): doce reparaciones con Search Attributes, para buscarlas por sucursal, cliente y etapa.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal. El servidor de desarrollo guarda todo en memoria, así que los cuatro Search Attributes se crean cada vez que lo iniciás:

```bash
temporal server start-dev \
  --search-attribute Branch=Keyword \
  --search-attribute CustomerId=Keyword \
  --search-attribute Stage=Keyword \
  --search-attribute StageSince=Datetime
```

```bash
node worker.ts
```

```bash
node client.ts
```

El Client inicia `repair-21` a `repair-32` en tres sucursales. Buscalas con el CLI:

```bash
temporal workflow list --query "CustomerId = 'c-2291'"
```

```bash
temporal workflow count --query "Branch = 'centro' GROUP BY ExecutionStatus"
```

La lección muestra el historial de `repair-25` grabado con [`record-history.ts`](../record-history.ts). Desde la raíz del repositorio:

```bash
node examples/record-history.ts repair-25 find-and-follow/repair-console
```
