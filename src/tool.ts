/** What makes this tool different from the others. src/base and the config files read it. */
export const TOOL = {
  /** Repository, database and backup name. Changing it after release loses people's data. */
  id: 'tool-ideas',
  name: 'Ideas',
  description: 'Registro de ideas para tools personales',
  /** Path where it is served: '/<id>/' on GitHub Pages, '/' on its own domain. */
  base: '/tool-ideas/',
}
