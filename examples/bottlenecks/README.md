# Dónde está el cuello de botella

El proyecto de la lección 5.5 de [Perdura](../../README.md): 60 reparaciones piden su precio a la vez a un proveedor que tarda 2 segundos en cada uno. Cambias los slots del Worker, la cantidad de Workers y el límite del proveedor, y comparas cuánto tardan.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instala las dependencias con `npm install` y ejecuta cada comando en su propia terminal:

```bash
temporal server start-dev
```

Inicia el proveedor. Escucha en el puerto 9400; para usar otro, define `SUPPLIER_PORT` en esta terminal y en la del Worker. Sin argumento, no tiene límite:

```bash
node supplier.ts
```

Inicia un Worker con 5 slots de Activity:

```bash
node worker.ts 5
```

Inicia las 60 reparaciones y espera sus precios. Muestra cuánto tardaron, cerca de 24 segundos:

```bash
node client.ts
```

Reinicia el Worker con `node worker.ts 20` y repite: cerca de 6 segundos. Luego reinicia el proveedor con un límite de 5 solicitudes a la vez, y repite con el Worker de 20 slots: tarda cerca de 10 minutos, y el proveedor muestra cuántas solicitudes rechazó en cada tanda.

```bash
node supplier.ts 5
```

Con el límite puesto, reinicia el Worker con `node worker.ts 5` y repite: vuelven los 24 segundos, sin rechazos.
