# Cloud o self-hosted

El proyecto de la lección 5.1 de [Perdura](../../README.md): un Client y un Worker que leen su conexión de un perfil, y una reparación que sobrevive a la caída del servicio solo si sobrevive su base de datos.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal. El servidor guarda su base en el archivo `repairs.db`:

```bash
temporal server start-dev --db-filename repairs.db
```

```bash
node worker.ts
```

```bash
node client.ts
```

`client.ts` inicia `repair-17`, que pide el presupuesto y espera un minuto. Detené el servidor con Ctrl+C antes de que pase el minuto. Después, volvé a iniciarlo con el mismo comando. El Worker termina la reparación: el Timer estaba en `repairs.db`.

Mientras el servidor está detenido, iniciar otra reparación falla con `Failed to connect before the deadline`:

```bash
node client.ts 18
```

Ni `client.ts` ni `worker.ts` tienen una dirección: `loadClientConnectConfig()` la lee de las variables de entorno o de un perfil, y sin nada configurado usa `localhost:7233`. `temporal.toml` tiene dos perfiles de ejemplo. Para usar uno:

```bash
TEMPORAL_CONFIG_FILE=temporal.toml TEMPORAL_PROFILE=cloud node client.ts
```

El perfil `cloud` es un ejemplo: necesita la dirección y el Namespace de tu cuenta de Temporal Cloud, y la API key en `TEMPORAL_API_KEY`.
