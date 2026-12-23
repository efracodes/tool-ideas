# Ideas

Un registro simple de ideas para otras tools personales. Corre completo en el browser, funciona sin internet y se instala como app.

**Abrir:** https://efracodes.github.io/tool-ideas/

## Tus datos

Las ideas se guardan solo en tu browser, en una base de datos Postgres local ([PGlite](https://pglite.dev)). No hay cuentas ni servidor. Si borras los datos del sitio, se pierden: usa **⋯ → Exportar respaldo** para guardar una copia o pasarla a otro dispositivo.

## Desarrollo

```bash
npm install
npm run dev
```

| Comando | Qué hace |
|---|---|
| `npm test` | Pruebas de datos, respaldo y búsqueda |
| `npm run build` | Revisa tipos y genera `dist/` |
| `npm run test:e2e` | Pruebas en browser sobre `dist/` (necesita Chrome) |

Cada push a `main` se prueba en Chromium y WebKit, y se publica si todo pasa. El diseño está en [`docs/design.md`](docs/design.md).

## Licencia

[MIT](LICENSE). Las letras Outfit y DM Mono usan la [SIL Open Font License](https://openfontlicense.org).

Hecho por [efra.codes](https://efra.codes/).
