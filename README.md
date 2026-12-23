# Ideas

Un registro simple de ideas para otras tools personales. Corre completo en el browser, funciona sin internet y se instala como app.

**Abrir:** https://efracodes.github.io/tool-ideas/

| Clara | Oscura |
|---|---|
| ![Ideas en vista clara: la lista a la izquierda y las notas de una idea a la derecha](docs/screenshots/light.png) | ![Ideas en vista oscura](docs/screenshots/dark.png) |

<p align="center">
  <img src="docs/screenshots/phone-light.png" width="260" alt="Ideas en el celular, vista clara">
  <img src="docs/screenshots/phone-dark.png" width="260" alt="Ideas en el celular, vista oscura">
</p>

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
| `npm run screenshots` | Rehace las imágenes de este README con `dist/` |

Cada push a `main` se prueba en Chromium y WebKit, y se publica si todo pasa. El diseño está en [`docs/design.md`](docs/design.md). Lo que hay en `src/base/` es [común a todas las tools](src/base/README.md).

## Licencia

[MIT](LICENSE). Las letras Outfit y DM Mono usan la [SIL Open Font License](src/base/fonts/OFL.txt).

Hecho por [efra.codes](https://efra.codes/).
