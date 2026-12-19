# Workers listos para producción

El proyecto de la lección 5.2 de [Perdura](../../README.md): un Worker que cierra en orden mientras otro sigue encendido, para ver qué pasa con un pedido en curso según el valor de `shutdownGraceTime`.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

Prepara el código de los Workflows, como lo haría la construcción de la imagen. Escribe `workflow-bundle.js`, que carga el Worker:

```bash
node bundle.ts
```

Inicia dos Workers, cada uno en su terminal:

```bash
node worker.ts
```

Inicia la reparación 17. En el Worker que muestra `attempt 1 sends the order`, pulsa Ctrl+C antes de 5 segundos: con `shutdownGraceTime` de 25 segundos, termina el pedido y luego se apaga.

```bash
node client.ts
```

Cambia `'25 seconds'` por `'10 seconds'` en `worker.ts`, reinicia los dos Workers y repite: el intento se corta 10 segundos después del Ctrl+C y el otro Worker lo repite desde cero.
