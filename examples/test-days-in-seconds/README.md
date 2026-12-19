# Probar tres días en segundos

El proyecto de la lección 4.1 de [Perdura](../../README.md): tres pruebas de `quoteWorkflow`, el presupuesto que recuerda al primer día y vence al tercero. Dos ejecutan el Workflow con Activities falsas en el servidor de pruebas, que salta el tiempo. La tercera ejecuta una Activity sola, sin servidor.

Requiere Node 24 y conexión a internet: `TestWorkflowEnvironment.createTimeSkipping()` descarga el servidor de pruebas de Temporal (`temporal-test-server`) y lo guarda en la carpeta temporal del sistema. Si esa copia tiene más de un día, el SDK la borra y la descarga otra vez (la opción `ttl` cambia ese plazo). No hace falta iniciar otro servidor. En una Mac con Apple silicon, el SDK pide la versión para arm64 y el servidor de descargas la ofrece (`temporal-test-server_1.42.0_macOS_arm64`), así que no debería hacer falta Rosetta 2, aunque el comentario de `createTimeSkipping` en el SDK 1.28.0 diga lo contrario.

Al escribir la lección, estas pruebas se ejecutaron contra un servidor local con las esperas acortadas, no contra el servidor que salta el tiempo: esa descarga no se hizo. Lo que la lección dice de ese servidor sale de la documentación y del código del SDK.

Instala las dependencias con `npm install` y ejecuta:

```bash
npm test
```

`npm test` es `node --test`: ejecuta cada archivo `*.test.ts` en un proceso aparte. `expired.test.ts` y `approved.test.ts` inician cada uno su propio servidor de pruebas, con su propio reloj.
