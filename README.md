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

Los textos están en `src/i18n/`. TypeScript avisa si falta una traducción.

## Licencias

- Código y resto del repositorio: [MIT](LICENSE)
- Tipografías, en `src/fonts/`: SIL Open Font License 1.1, con su texto junto a cada archivo
- Lecciones, en `content/`: [CC BY 4.0](LICENSE-CONTENT)

Proyecto independiente. No está afiliado a Temporal Technologies ni cuenta con su respaldo.
