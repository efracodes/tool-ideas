import type { Db } from '../base/database'
import type { Idea } from '../ideas'

const COLUMNS = `id, title, notes, status, created_at as "createdAt", updated_at as "updatedAt"`

const LIST_IDEAS = `select ${COLUMNS} from ideas order by created_at desc, id desc`

export async function listIdeas(db: Db): Promise<Idea[]> {
  return (await db.query<Idea>(LIST_IDEAS)).rows
}

export async function addIdea(db: Db, id: string, title: string): Promise<void> {
  await db.query('insert into ideas (id, title) values ($1, $2) on conflict (id) do nothing', [id, title.trim()])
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
