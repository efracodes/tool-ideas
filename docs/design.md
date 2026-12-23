# Diseño

**Objetivo:** anotar ideas para otras tools sin complicaciones. También sirve para probar la base técnica que usarán las siguientes.

**Fuera de alcance por ahora:** cuentas, sync, etiquetas, prioridades e IA.

## Decisiones

- **Una tabla, `ideas`.** El esquema y sus migraciones están en `src/db/migrations.ts`. Una migración publicada no se edita: se agrega otra.
- **Lista para un backend opcional (Phoenix/Ash).** Los IDs son UUIDv7, los tipos son de Postgres y cada idea lleva `updated_at`.
- **La base técnica es común a todas las tools** y está en `src/base/`: varias pestañas, respaldo, marca y arranque. El porqué está en el skill `browser-tool` de [`claude-skills`](https://github.com/efracodes/claude-skills/blob/main/plugins/browser-tools/skills/browser-tool/references/arquitectura.md).
- **Guardado sin botón.** `createSaver` guarda un cambio a la vez y junta los que llegan mientras tanto.
- **Importar nunca borra.** De una idea repetida se conserva la versión con `updated_at` más reciente.
- **Marca efra.codes.** Colores, logo y letras (Outfit y DM Mono) son los de https://efra.codes. Hay vista clara y oscura, según el dispositivo. El dorado no se lee como texto sobre crema: ahí el acento es un rojo oscuro. Las letras van dentro de la app para que funcione sin internet.
- **React**, porque es la opción con más soporte. Se descartó LiveView porque necesita servidor.
- **Sin claves ni secretos aquí.** Las apps de `efracodes.github.io` comparten origen, así que una podría leer los datos de otra. Una tool que guarde credenciales necesita su propio dominio.
