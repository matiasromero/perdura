# Perdura

Sitio web para aprender [Temporal.io](https://temporal.io) de cero a producción, en español e inglés, con ejemplos en TypeScript.

**Estado:** en construcción. Está lista la base: portada provisional en dos idiomas, estilos, pruebas y CI. Todavía no hay lecciones.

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
pnpm test:mutation
```

Tarda varios minutos y modifica los archivos de `src/` mientras corre; al terminar los restaura. No edites código mientras tanto. El CI los ejecuta en cada PR a `main`.

El CI corre en una [PC propia](.github/runner/README.md).

Los textos están en `src/i18n/`. TypeScript avisa si falta una traducción.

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
- Lecciones, en `content/`: [CC BY 4.0](LICENSE-CONTENT)

Proyecto independiente. No está afiliado a Temporal Technologies ni cuenta con su respaldo.
