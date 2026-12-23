import { PGlite } from '@electric-sql/pglite'
import { expect, test } from 'vitest'
import { migrate } from '../../src/base/database'

const FIRST = 'create table notes (text text)'
const SECOND = "alter table notes add column status text default 'new'"

test('applies only the missing migrations and keeps the data', async () => {
  const db = await PGlite.create()
  await migrate(db, [FIRST])
  await db.query("insert into notes values ('uno')")
  await migrate(db, [FIRST, SECOND])
  await migrate(db, [FIRST, SECOND])
  expect((await db.query('select * from notes')).rows).toEqual([{ text: 'uno', status: 'new' }])

  await expect(migrate(db, [FIRST, SECOND, 'drop table notes', 'not sql'])).rejects.toThrow()
  expect((await db.query('select * from notes')).rows).toHaveLength(1)
  await db.close()
})
