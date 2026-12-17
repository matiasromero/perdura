# Perdura

Sitio web para aprender [Temporal.io](https://temporal.io) de cero a producción, en español e inglés, con ejemplos en TypeScript.

**Estado:** en construcción. Se puede ver el camino completo, leer siete lecciones y usar dos simuladores, en los dos idiomas. Las otras 28 están en preparación.

- [PRD.md](PRD.md): qué se construye y por qué
- [PRODUCT.md](PRODUCT.md): resumen del producto para el trabajo de diseño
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

Solo hay dos clases de tests: e2e con Playwright, y mutation tests con Stryker, que cambian el código a propósito y comprueban que los e2e lo detecten:

```bash
pnpm test:mutation:changed
```

Ese comando prueba solo los archivos que cambiaron desde `origin/development` y suele tardar uno o dos minutos. `pnpm test:mutation` prueba todo, en unos 10 minutos. Los dos trabajan sobre una copia, así que puedes seguir editando.

El CI corre los e2e en cada PR. Los mutation tests corren solo en los PR a `main`, sobre lo que cambió desde la última versión.

El CI corre en una [PC propia](.github/runner/README.md).

| Qué | Dónde |
|---|---|
| Textos de la interfaz | `src/i18n/` |
| Camino: niveles, lecciones y sus fuentes | `src/content/` |
| Lecciones | `src/content/lessons/`, un archivo MDX por idioma |
| Simulador | `src/simulator/` |
| Código que muestran las lecciones | [`examples/typescript/`](examples/typescript/README.md), [`examples/first-workflow/`](examples/first-workflow/README.md), [`examples/workflows-and-activities/`](examples/workflows-and-activities/README.md), [`examples/read-an-event-history/`](examples/read-an-event-history/README.md) y [`examples/replay-and-determinism/`](examples/replay-and-determinism/README.md) |

Para publicar una lección, reemplaza sus dos archivos MDX, uno por idioma, y pon su código en `examples/`. No hace falta tocar nada más. `<ExampleCode file="typescript/src/workflows.ts" only="repairWorkflow" />` muestra un archivo de `examples/`, o solo una de sus declaraciones de primer nivel. Si el archivo o la declaración no existen, el build se detiene y dice cuál falta. La fecha de revisión y si el código está probado van en `src/content/lessons.ts`.

Los historiales del simulador se graban en un servidor real de Temporal. Si cambia el Workflow del ejemplo, hay que [grabarlos de nuevo](examples/typescript/README.md#grabar-los-historiales). Los de las lecciones 1.3 y 2.1 tienen su propio script, en [`examples/read-an-event-history/`](examples/read-an-event-history/README.md) y [`examples/replay-and-determinism/`](examples/replay-and-determinism/README.md).

## Ramas y versiones

| Rama | Para qué | ¿Publica en Vercel? |
|---|---|---|
| `main` | Lo que está en producción | Sí |
| `development` | Integración del trabajo diario | No |
| `feat/…`, `fix/…`, `docs/…` | Un cambio, sale de `development` y vuelve con un PR | No |

**Cambio normal:** rama desde `development`, PR hacia `development`, CI en verde y merge.

**Publicar una versión:**

1. En una rama desde `development`, sube la versión: `npm version minor --no-git-tag-version`. Usa `patch` para correcciones y `minor` para funciones o lecciones nuevas. La `1.0.0` es el lanzamiento.
2. Lleva ese cambio a `development` con un PR.
3. Abre un PR de `development` a `main`. El CI falla si esa versión ya se publicó.
4. Haz el merge con **Create a merge commit**, sin squash, para que las dos ramas no se separen.

Al llegar a `main`, Vercel publica el sitio y GitHub crea el tag y el release `vX.Y.Z`. El pie del sitio muestra la versión.

**Urgencia en producción:** rama `fix/…` desde `main`, con `patch`, y PR a `main`. Después, un PR de `main` a `development`.

La regla de Vercel está en [vercel.json](vercel.json).

## Licencias

- Código y resto del repositorio: [MIT](LICENSE)
- Tipografías, en `src/fonts/`: SIL Open Font License 1.1, con su texto junto a cada archivo
- Lecciones, en `src/content/`: [CC BY 4.0](LICENSE-CONTENT)

Proyecto independiente. No está afiliado a Temporal Technologies ni cuenta con su respaldo.
