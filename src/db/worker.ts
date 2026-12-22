import { PGlite } from '@electric-sql/pglite'
import { worker } from '@electric-sql/pglite/worker'
import { migrate } from './repo'

worker({
  async init() {
    const db = await PGlite.create('idb://tool-ideas')
    await migrate(db)
    return db
  },
})
