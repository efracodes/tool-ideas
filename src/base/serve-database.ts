import { PGlite } from '@electric-sql/pglite'
import { worker } from '@electric-sql/pglite/worker'
import { TOOL } from '../tool'
import { migrate } from './database'

/** Runs inside the worker, so the page does not load the database engine too. */
export function serveDatabase(migrations: string[]) {
  void worker({
    async init() {
      const db = await PGlite.create(`idb://${TOOL.id}`)
      await migrate(db, migrations)
      return db
    },
  })
}
