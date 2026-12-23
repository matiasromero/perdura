# Datos: tamaño y privacidad

El proyecto de la lección 5.6 de [Perdura](../../README.md): el código de desbloqueo de un teléfono, en el historial sin cifrar y con un Payload Codec que cifra con AES-GCM de `node:crypto`.

Requiere Node 24 y el [CLI de Temporal](https://docs.temporal.io/cli/setup-cli). Instalá las dependencias con `npm install` y ejecutá cada comando en su propia terminal. El servidor de desarrollo guarda todo en memoria, así que el Search Attribute se crea cada vez que lo iniciás:

```bash
temporal server start-dev --search-attribute CustomerId=Keyword
```

Sin codec, el Client inicia `repair-16`:

```bash
node worker.ts plain
```

```bash
node client.ts plain
```

```bash
temporal workflow show -w repair-16 --detailed
```

Con el codec en el Worker y en el Client, el Client inicia `repair-17`. Antes, detené el Worker anterior:

```bash
node worker.ts
```

```bash
node client.ts
```

```bash
temporal workflow show -w repair-17 --detailed
```

La clave de cifrado de `codec.ts` es solo para este ejemplo. `failure-converter.ts` cifra también los mensajes de error: para usarlo, agregá `failureConverterPath` a `dataConverter` en `codec.ts`, como explica la lección.
