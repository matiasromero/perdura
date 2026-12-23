# Taller

El ejemplo de las lecciones 0.2 y 0.3 de [Perdura](../../README.md): un taller crea un presupuesto, espera tres días y le recuerda al cliente que lo apruebe.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli).

```bash
temporal server start-dev
```

En otra terminal:

```bash
npm install
node src/worker.ts
```

Y en una tercera:

```bash
node src/client.ts
```

## Grabar los historiales

El simulador del sitio muestra historiales grabados en un servidor real: tres ejecuciones, con el Worker muerto en momentos distintos. Este comando inicia su propio servidor, los graba en `src/simulator/histories/` y tarda alrededor de un minuto:

```bash
npm run record
```

Si `temporal` no está en el `PATH`, indicá dónde está con `TEMPORAL_CLI=/ruta/a/temporal`.
