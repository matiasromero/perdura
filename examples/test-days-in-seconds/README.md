# Probar tres días en segundos

El proyecto de la lección 4.1 de [Perdura](../../README.md): tres tests de `quoteWorkflow`, el Workflow que manda un recordatorio al cumplirse un día y da por vencido el presupuesto a los tres. Dos lo ejecutan con Activities falsas (mocks) en el servidor de test, que salta el tiempo. El tercero ejecuta una Activity sola, sin servidor.

Requiere Node 24 y conexión a internet: `TestWorkflowEnvironment.createTimeSkipping()` descarga el servidor de test de Temporal (`temporal-test-server`) y lo guarda en la carpeta temporal del sistema. Si esa copia tiene más de un día, el SDK la borra y la descarga otra vez (la opción `ttl` cambia ese plazo). No hace falta iniciar otro servidor.

En una Mac con Apple silicon, el SDK pide la versión para arm64, y el servidor de descargas la ofrece (`temporal-test-server_1.42.0_macOS_arm64`). No debería hacer falta Rosetta 2, aunque el comentario de `createTimeSkipping` en el SDK 1.28.0 diga lo contrario.

Cuando se escribió la lección, estos tests se ejecutaron contra un servidor local con las esperas acortadas, no contra el servidor que salta el tiempo: esa descarga no se hizo. Lo que la lección dice de ese servidor sale de la documentación y del código del SDK.

Instalá las dependencias con `npm install` y ejecutá:

```bash
npm test
```

`npm test` es `node --test`: ejecuta cada archivo `*.test.ts` en un proceso aparte. `expired.test.ts` y `approved.test.ts` inician cada uno un servidor de test, con su propio reloj.
