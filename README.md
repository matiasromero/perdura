# Perdura

Sitio web para aprender [Temporal.io](https://temporal.io) de cero a producción, en español e inglés, con ejemplos en TypeScript.

**Estado:** en construcción. Se pueden leer las 35 lecciones del camino, usar cinco simuladores, consultar la referencia y buscar, en los dos idiomas, y marcar las lecciones completadas: en el navegador o, entrando con Google, en una cuenta. Al completar las 35 hay un diploma, sin validez legal.

- [PRD.md](PRD.md): qué se construye y por qué
- [PRODUCT.md](PRODUCT.md): resumen del producto para el trabajo de diseño
- [docs/estilo.md](docs/estilo.md): cómo se escribe el español del sitio
- [docs/research/](docs/research/): investigación con fuentes

## Desarrollo

Requiere Node 24, pnpm y Google Chrome para las pruebas.

```bash
pnpm install
pnpm dev
```

Antes de subir cambios:

```bash
pnpm lint && pnpm typecheck && pnpm build && pnpm test
```

`pnpm test` usa el build de producción. Para probar un sitio publicado: `BASE_URL=https://... pnpm test`.

`pnpm build` hace dos builds de Next.js y, entre ellos, arma con [Pagefind](https://pagefind.app) el índice de búsqueda a partir de las páginas ya generadas. El índice queda en `public/pagefind/`, que no se sube a git, y el segundo build lo publica. Si el índice sale vacío o con distinta cantidad de páginas en cada idioma, el build falla. Los tests de búsqueda necesitan ese índice. Con `pnpm dev`, la búsqueda no funciona hasta correr `pnpm build` una vez, y usa el índice de ese build.

### Cuentas y progreso

El progreso sin cuenta vive en el `localStorage` del navegador. Con cuenta, en una base Postgres de Neon, a través de [Better Auth](https://www.better-auth.com) (solo Google) y [Drizzle](https://orm.drizzle.team). Las lecciones siguen siendo páginas estáticas: el progreso se pide aparte, desde el navegador. El nombre que la persona escribe para su diploma queda siempre en el navegador, tenga cuenta o no.

Las variables viven solo en Vercel y no se copian a ninguna máquina: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` y `DATABASE_URL`, que pone la integración de Neon. Google tiene registrada la dirección `/api/auth/callback/google`, sin barra final: `next.config.ts` deja las direcciones de `/api/` sin la redirección que agrega la barra.

Sin variables, `pnpm dev` sirve todo el sitio y guarda el progreso en el navegador; entrar con Google no funciona y `/api/progress` responde 503. Para probar las cuentas en tu máquina, `PERDURA_E2E=1 pnpm dev`: el servidor guarda los datos en memoria con [PGlite](https://pglite.dev) y acepta una entrada de prueba en `POST /api/auth/test/sign-in` con `{ "name", "email" }`, la misma que usan los tests. Esa entrada solo existe con `PERDURA_E2E=1`, sin `DATABASE_URL` y fuera de Vercel.

Las tablas están en `src/db/schema.ts`. Si cambian, `pnpm db:generate --name <qué cambia>` escribe la migración en `src/db/migrations/`, que se sube a git. Vercel la aplica al final de cada build de `main` (`scripts/migrate.mjs`, desde `vercel.json`), con la `DATABASE_URL` de ese build. Una migración ya aplicada no se repite, y cada una corre en una transacción. Sin `DATABASE_URL`, el script no hace nada.

Los tests levantan el sitio con valores falsos (`tests/servers.ts`) y la base en memoria: no necesitan red ni secretos. `tests/guard.spec.ts` levanta además, sobre el mismo build, un servidor sin `PERDURA_E2E`, otro con `VERCEL=1` y otro con una `DATABASE_URL` que no responde.

Solo hay dos clases de tests: e2e con Playwright, y mutation tests con Stryker, que cambian el código a propósito y comprueban que los e2e lo detecten:

```bash
pnpm test:mutation:changed
```

Ese comando prueba solo las líneas que cambiaron desde `origin/development`. Un archivo nuevo se prueba entero. Un archivo dentro de una carpeta con corchetes, como `src/app/[lang]/`, también: Stryker no acepta un rango de líneas en esas rutas. `pnpm test:mutation` prueba todo: hoy son 4937 mutantes. Los dos trabajan sobre una copia, así que podés seguir editando. Cada mutante levanta el sitio en su propio puerto, a partir del 20000, y la primera pasada, sin mutante, en el 19999: si dos corridas comparten máquina, dale a una otra base con `MUTANT_PORTS`.

Probar por líneas deja fuera los mutantes que solo en parte caen en ellas, como el que vacía una función entera. No cuentan como detectados: no entran en el puntaje. Para la versión 0.9.0 fueron 36. Lo que sí entra debe llegar al 90 %, igual que antes.

En una corrida de mutation tests, los tests que se repiten una vez por lección (que la lección es accesible y cabe en la pantalla, que su código se ve entero en cada ancho, que cada pregunta tiene una sola respuesta correcta, que el repaso dice cuándo se revisó) corren sobre una muestra de las lecciones: en el orden del camino, cada una que trae algo que ninguna anterior trae, como un componente, un simulador, código probado o sin probar, o ser la primera o la última. Un mutante cambia el código, y todas las lecciones corren el mismo código. La muestra es parte de la suite completa, con los mismos tests: lo que ella detecta, la suite completa también lo detecta, así que el puntaje puede salir más bajo que con todas las lecciones, nunca más alto. Para probar un mutante contra todas las lecciones, agregá `EVERY_LESSON=1` y elegí sus líneas: `EVERY_LESSON=1 pnpm test:mutation --mutate "src/components/question.tsx:12-12"`.

Cuánto tarda depende de cuántos mutantes haya. Antes de probarlos, Stryker hace el build y pasa los e2e una vez, sin mutantes: unos seis minutos en una Mac. Cada mutante empieza por los tests que mejor conocen su archivo y se detiene en el primero que falla. Las líneas que cambiaron después de la versión 0.9.0, 837 mutantes, tardaron 38 minutos en esa Mac con `--concurrency 5`. Las de la referencia y la búsqueda, 862 mutantes, tardaron 31 minutos en esa Mac, con la concurrencia por defecto. Para la versión 0.9.0, probar por líneas deja 508 mutantes en vez de 931.

El CI corre los e2e en cada PR. Los mutation tests corren solo en los PR a `main`, sobre las líneas que cambiaron desde la última versión. Ese trabajo tiene un límite de seis horas: el de la versión 0.11.0 probó 1430 mutantes en 64 minutos en la PC del CI, y la 0.12.0 trae 2902.

El CI corre en una [PC propia](.github/runner/README.md). Un test que falla porque la red de esa PC cambió mientras corría (el navegador dice `net::ERR_NETWORK_CHANGED`; pasa, por ejemplo, cuando la PC acaba de prender) se prueba una vez más, después de los demás: si entonces pasa, el trabajo sale en verde, el resumen lo cuenta como flaky y el error del primer intento queda como anotación del trabajo. Ninguna otra falla tiene un segundo intento.

| Qué | Dónde |
|---|---|
| Textos de la interfaz | `src/i18n/` |
| Camino: niveles, lecciones y sus fuentes | `src/content/` |
| Lecciones | `src/content/lessons/`, un archivo MDX por idioma |
| Referencia: glosario, hoja de timeouts y reintentos, versiones | `src/content/glossary*.ts`, `src/content/reference*.ts`, `src/content/versions.ts` y `src/content/reference/`, un archivo MDX por idioma |
| Búsqueda | `src/components/search.tsx` y `scripts/search-index.mjs`, que arma el índice |
| Simuladores | `src/simulator/` |
| Palabras y tono del español | `docs/estilo.md`; `tests/style.spec.ts` lo controla |
| Progreso, cuentas y diploma | `src/progress/` en el navegador; `src/app/api/`, `src/auth/` y `src/db/` en el servidor |
| Código que muestran las lecciones | `examples/<slug>/`, una carpeta con su propio README por cada lección que tiene código. La de las lecciones 0.2 y 0.3 es [`examples/typescript/`](examples/typescript/README.md); la 0.1, la 0.4 y la 6.4 no tienen código |
| Historiales que muestran las lecciones | `src/content/histories/<slug>/` |

Para publicar una lección, reemplazá sus dos archivos MDX, uno por idioma, y poné su código en `examples/`. No hace falta tocar nada más. `<ExampleCode file="typescript/src/workflows.ts" only="repairWorkflow" />` muestra un archivo de `examples/`, o solo una de sus declaraciones de primer nivel. Si el archivo o la declaración no existen, el build se detiene y dice cuál falta. La fecha de revisión y si el código está probado van en `src/content/lessons.ts`.

Los historiales se graban en un servidor real de Temporal, nunca se escriben a mano. Si cambia el Workflow del ejemplo, hay que [grabar de nuevo](examples/typescript/README.md#grabar-los-historiales) los del simulador. Los de los simuladores de las lecciones 2.1 y 2.4 tienen su propio script, en [`examples/replay-and-determinism/`](examples/replay-and-determinism/README.md) y [`examples/idempotency/`](examples/idempotency/README.md). El de la 2.6 usa los historiales que muestra la lección, y el de la 4.2, los de [`examples/replay-in-ci/histories/`](examples/replay-in-ci/README.md). Los que una lección muestra en su texto se guardan con `node examples/record-history.ts <workflow-id> <slug>/<nombre>`, que le pide el historial al CLI de Temporal y le quita las horas, los Run Ids, el nombre de la máquina y tu nombre de usuario. La lección lo muestra con `<EventHistory of="<slug>/<nombre>" />`.

### Ejemplos

Cada lección con código tiene su proyecto en `examples/<slug>/`, con un `package.json` de versiones fijas; las lecciones 0.2 y 0.3 comparten `examples/typescript/`. El lector abre solo esa carpeta, corre `npm install` y sigue la lección.

`examples/` es además un proyecto privado que solo sirve para comprobarlos. Tiene todos los paquetes que usa algún ejemplo, con las mismas versiones. Node y TypeScript buscan `node_modules` en las carpetas de arriba, así que con esa instalación podés comprobar y ejecutar cualquier ejemplo:

```bash
cd examples
pnpm install
pnpm typecheck
```

`pnpm typecheck` revisa primero que cada ejemplo pida solo paquetes que están en `examples/package.json`, con la misma versión, y que importe solo lo que pide. Después revisa los tipos de todos los ejemplos, en modo estricto. El CI lo corre en cada PR.

Si un ejemplo necesita un paquete nuevo, agregalo con la misma versión en su `package.json` y en `examples/package.json`, y corré `pnpm install` en `examples/`. `examples/typescript` sigue siendo un proyecto aparte, con su propia instalación.

## Ramas y versiones

| Rama | Para qué | ¿Publica en Vercel? |
|---|---|---|
| `main` | Lo que está en producción | Sí |
| `development` | Integración del trabajo diario | No |
| `feat/…`, `fix/…`, `docs/…` | Un cambio, sale de `development` y vuelve con un PR | No |

**Cambio normal:** rama desde `development`, PR hacia `development`, CI en verde y merge.

**Publicar una versión:**

1. En una rama desde `development`, subí la versión: `npm version minor --no-git-tag-version`. Usá `patch` para correcciones y `minor` para funciones o lecciones nuevas. La `1.0.0` es el lanzamiento.
2. Llevá ese cambio a `development` con un PR.
3. Abrí un PR de `development` a `main`. El CI falla si esa versión ya se publicó.
4. Hacé el merge con **Create a merge commit**, sin squash, para que las dos ramas no se separen.

Al llegar a `main`, Vercel publica el sitio y GitHub crea el tag y el release `vX.Y.Z`. El pie del sitio muestra la versión.

**Urgencia en producción:** rama `fix/…` desde `main`, con `patch`, y PR a `main`. Después, un PR de `main` a `development`.

La regla de Vercel y el comando con el que construye el sitio están en [vercel.json](vercel.json).

## Licencias

- Código y resto del repositorio: [MIT](LICENSE)
- Tipografías, en `src/fonts/`: SIL Open Font License 1.1, con su texto junto a cada archivo
- Lecciones y textos de la referencia, en `src/content/`: [CC BY 4.0](LICENSE-CONTENT)

Proyecto independiente. No está afiliado a Temporal Technologies ni cuenta con su respaldo.
