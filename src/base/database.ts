import type { PGliteInterface } from '@electric-sql/pglite'
import { PGliteWorker } from '@electric-sql/pglite/worker'
import { TOOL } from '../tool'

export type Db = Pick<PGliteInterface, 'query' | 'exec' | 'transaction'>
export type Database = PGliteWorker

/** All tabs share one database: PGlite elects a tab to run it and the others go through it. */
export function openDatabase(databaseWorker: Worker): Promise<Database> {
  return PGliteWorker.create(databaseWorker, { id: TOOL.id })
}

/** Applies in order the migrations this database does not have yet, or none if one fails. */
export async function migrate(db: Db, migrations: string[]): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.exec('create table if not exists schema_migrations (version int primary key)')
    // If two workers start at once, the second waits here and then finds the work done.
    await tx.exec('lock table schema_migrations in exclusive mode')
    const { rows } = await tx.query<{ version: number }>(
      'select coalesce(max(version), 0) as version from schema_migrations',
    )
    for (let version = rows[0]!.version + 1; version <= migrations.length; version++) {
      await tx.exec(migrations[version - 1]!)
      await tx.query('insert into schema_migrations values ($1)', [version])
    }
  })
}
