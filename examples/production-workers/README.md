# Workers listos para producción

El proyecto de la lección 5.2 de [Perdura](../../README.md): un Worker que cierra en orden mientras otro sigue corriendo, para ver qué pasa con un pedido en curso según el valor de `shutdownGraceTime`.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

```bash
temporal server start-dev
```

Empaquetá el código de los Workflows, como se haría al construir la imagen del contenedor. El comando escribe `workflow-bundle.js`, que carga el Worker:

```bash
node bundle.ts
```

Iniciá dos Workers, cada uno en su terminal:

```bash
node worker.ts
```

Iniciá la reparación 17. En el Worker que muestra `attempt 1 sends the order`, apretá Ctrl+C antes de los 5 segundos: con `shutdownGraceTime` de 25 segundos, termina el pedido y después se detiene.

```bash
node client.ts
```

Cambiá `'25 seconds'` por `'10 seconds'` en `worker.ts`, reiniciá los dos Workers y repetí: el intento se corta 10 segundos después del Ctrl+C, y el otro Worker lo repite desde cero.
