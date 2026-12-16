# Taller

El ejemplo que usan las lecciones de [Perdura](../../README.md): un taller crea un presupuesto, espera tres días y le recuerda al cliente que lo apruebe.

Requiere Node 24, pnpm y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli).

```bash
temporal server start-dev
```

En otra terminal:

```bash
pnpm install
pnpm worker
```

Y en una tercera:

```bash
pnpm start
```

## Grabar los historiales

El simulador del sitio muestra historiales grabados en un servidor real: una ejecución sin caídas y tres con el Worker muerto en momentos distintos. Este comando inicia su propio servidor, los graba en `src/simulator/histories/` y tarda alrededor de un minuto:

```bash
pnpm record
```

Si `temporal` no está en el `PATH`, indica dónde está con `TEMPORAL_CLI=/ruta/a/temporal`.
