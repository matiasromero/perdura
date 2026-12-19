# Cloud o self-hosted

El proyecto de la lección 5.1 de [Perdura](../../README.md): un Client y un Worker que leen su conexión de un perfil, y una reparación que sobrevive a un servicio apagado solo si su base de datos sobrevive.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal. El servidor guarda su base en el archivo `repairs.db`:

```bash
temporal server start-dev --db-filename repairs.db
```

```bash
node worker.ts
```

```bash
node client.ts
```

`client.ts` inicia `repair-17`, que pide el presupuesto y espera un minuto. Detén el servidor con Ctrl+C antes de que pase el minuto, y vuelve a iniciarlo con el mismo comando después. El Worker termina la reparación: el Timer estaba en `repairs.db`.

Mientras el servidor está detenido, iniciar otra reparación falla con `Failed to connect before the deadline`:

```bash
node client.ts 18
```

Ni `client.ts` ni `worker.ts` tienen una dirección: `loadClientConnectConfig()` la lee del entorno, y sin nada configurado usa `localhost:7233`. `temporal.toml` tiene dos perfiles de ejemplo. Para usar uno:

```bash
TEMPORAL_CONFIG_FILE=temporal.toml TEMPORAL_PROFILE=cloud node client.ts
```

El perfil `cloud` es un ejemplo: necesita la dirección y el Namespace de tu cuenta de Temporal Cloud, y la API key en `TEMPORAL_API_KEY`.
