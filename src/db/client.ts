import { live } from '@electric-sql/pglite/live'
import { PGliteWorker } from '@electric-sql/pglite/worker'

/** All tabs share one database: PGlite elects a tab to run it and the others go through it. */
export function openDatabase() {
  return PGliteWorker.create(new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }), {
    id: 'tool-ideas',
    extensions: { live },
  })
}

export type Database = Awaited<ReturnType<typeof openDatabase>>
