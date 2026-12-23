# Idempotencia: el efecto que no se repite

El proyecto de la lección 2.4 de [Perdura](../../README.md): una Activity que cobra una tarjeta en un sistema de pagos de otra empresa, y una red que pierde lo que lleva.

Necesitás Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal:

```bash
temporal server start-dev
```

```bash
CUT=after node payments.ts
```

```bash
node worker.ts
```

```bash
node client.ts
```

`payments.ts` es el sistema de pagos, en `http://localhost:4242`. Con `CUT=after` cobra y corta la conexión antes de responder; con `CUT=before` la corta antes de leer la solicitud; sin `CUT` no corta nada. Solo corta la primera. Temporal reintenta `chargeCard` a los 5 segundos, y el Client muestra el cobro que guardó el historial. Los cobros que anotó el sistema de pagos están en `http://localhost:4242/charges`.

En `changes/with-key.ts` está `chargeCard` con una clave de idempotencia. Copiá ese archivo sobre `activities.ts`, reiniciá el Worker y el sistema de pagos, y volvé a probar.

`record.ts` graba lo que muestra el simulador: los historiales de los tres cortes y los cobros de cada uno. Se ejecuta con `node record.ts` y tarda alrededor de 20 segundos. Inicia y detiene su propio sistema de pagos; `PAYMENTS_PORT` cambia su puerto.
