# Dónde está el cuello de botella

El proyecto de la lección 5.5 de [Perdura](../../README.md): 60 reparaciones piden su precio a la vez a un proveedor que tarda 2 segundos en cada uno. Cambiás los slots del Worker, la cantidad de Workers y el límite del proveedor, y comparás cuánto tardan.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

```bash
temporal server start-dev
```

Iniciá el proveedor. Escucha en el puerto 9400; para usar otro, definí `SUPPLIER_PORT` en esta terminal y en la del Worker. Sin argumento, no tiene límite:

```bash
node supplier.ts
```

Iniciá un Worker con 5 slots de Activity:

```bash
node worker.ts 5
```

Iniciá las 60 reparaciones. El Client espera sus precios y muestra cuánto tardaron: alrededor de 24 segundos.

```bash
node client.ts
```

Reiniciá el Worker con `node worker.ts 20` y repetí: alrededor de 6 segundos. Después reiniciá el proveedor con un límite de 5 solicitudes a la vez, y repetí con el Worker de 20 slots: tarda alrededor de 10 minutos, y el proveedor muestra cuántas solicitudes rechazó en cada tanda.

```bash
node supplier.ts 5
```

Con el límite puesto, reiniciá el Worker con `node worker.ts 5` y repetí: vuelven los 24 segundos, sin rechazos.
