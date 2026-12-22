import type { PGliteInterface } from '@electric-sql/pglite'
import type { Idea } from '../ideas'
import { migrations } from './migrations'

type Db = Pick<PGliteInterface, 'query' | 'exec' | 'transaction'>

const COLUMNS = `id, title, notes, status, created_at as "createdAt", updated_at as "updatedAt"`

export const LIST_IDEAS = `select ${COLUMNS} from ideas order by created_at desc, id desc`

export async function migrate(db: Db): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.exec('create table if not exists schema_migrations (version int primary key)')
    // Two tabs can start at once: the second waits here and then finds the work done.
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

export async function listIdeas(db: Db): Promise<Idea[]> {
  return (await db.query<Idea>(LIST_IDEAS)).rows
}

export async function addIdea(db: Db, title: string): Promise<Idea> {
  const { rows } = await db.query<Idea>(`insert into ideas (title) values ($1) returning ${COLUMNS}`, [title.trim()])
  return rows[0]!
}

export type IdeaPatch = Partial<Pick<Idea, 'title' | 'notes' | 'status'>>

export async function updateIdea(db: Db, id: string, patch: IdeaPatch): Promise<void> {
  await db.query(
    `update ideas set title = coalesce($2, title), notes = coalesce($3, notes),
       status = coalesce($4, status), updated_at = now() where id = $1`,
    [id, patch.title ?? null, patch.notes ?? null, patch.status ?? null],
  )
}

export async function deleteIdea(db: Db, id: string): Promise<void> {
  await db.query('delete from ideas where id = $1', [id])
}

export async function restoreIdea(db: Db, idea: Idea): Promise<void> {
  await importIdeas(db, [idea])
}

export async function countExisting(db: Pick<Db, 'query'>, ideas: Idea[]): Promise<number> {
  const { rows } = await db.query<{ count: number }>(
    'select count(*)::int as count from ideas where id = any($1::uuid[])',
    [ideas.map((idea) => idea.id)],
  )
  return rows[0]!.count
}

/** Adds the missing ideas. For the ones that exist, the most recent version wins. */
export async function importIdeas(db: Db, ideas: Idea[]): Promise<{ added: number; updated: number }> {
  return db.transaction(async (tx) => {
    const existing = await countExisting(tx, ideas)
    let written = 0
    for (const i of ideas) {
      const result = await tx.query(
        `insert into ideas (id, title, notes, status, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6)
         on conflict (id) do update set title = excluded.title, notes = excluded.notes,
           status = excluded.status, created_at = excluded.created_at, updated_at = excluded.updated_at
         where excluded.updated_at > ideas.updated_at`,
        [i.id, i.title, i.notes, i.status, i.createdAt, i.updatedAt],
      )
      written += result.affectedRows ?? 0
    }
    const added = ideas.length - existing
    return { added, updated: written - added }
  })
}
