import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { addIdea, countExisting, deleteIdea, importIdeas, listIdeas, migrate, restoreIdea, updateIdea } from '../src/db/repo'
import type { Idea } from '../src/ideas'

let db: PGlite
beforeAll(async () => {
  db = await PGlite.create()
  await migrate(db)
})
beforeEach(() => db.exec('delete from ideas'))
afterAll(() => db.close())

const idea = (over: Partial<Idea> = {}): Idea => ({
  id: '0193f000-0000-7000-8000-000000000001',
  title: 'Riego',
  notes: '',
  status: 'new',
  createdAt: new Date('2026-12-01T10:00:00.000Z'),
  updatedAt: new Date('2026-12-01T10:00:00.000Z'),
  ...over,
})

test('migrating twice keeps the ideas', async () => {
  await addIdea(db, 'Riego')
  await migrate(db)
  expect(await listIdeas(db)).toHaveLength(1)
})

test('a new idea has a trimmed title, no notes, status new and a UUIDv7', async () => {
  const added = await addIdea(db, '  Riego de plantas ')
  expect(added).toMatchObject({ title: 'Riego de plantas', notes: '', status: 'new' })
  expect(added.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  expect(added.createdAt).toBeInstanceOf(Date)
})

test('lists the most recent ideas first', async () => {
  for (const title of ['uno', 'dos', 'tres']) await addIdea(db, title)
  expect((await listIdeas(db)).map((i) => i.title)).toEqual(['tres', 'dos', 'uno'])
})

test('updating one field keeps the others and moves updatedAt', async () => {
  await restoreIdea(db, idea({ notes: 'cada lunes' }))
  await updateIdea(db, idea().id, { status: 'chosen' })
  const [saved] = await listIdeas(db)
  expect(saved).toMatchObject({ title: 'Riego', notes: 'cada lunes', status: 'chosen', createdAt: idea().createdAt })
  expect(saved!.updatedAt.getTime()).toBeGreaterThan(idea().updatedAt.getTime())
})

test('rejects an unknown status', async () => {
  const added = await addIdea(db, 'Riego')
  await expect(updateIdea(db, added.id, { status: 'otro' as never })).rejects.toThrow()
})

test('a deleted idea can be restored exactly as it was', async () => {
  await restoreIdea(db, idea({ notes: 'línea 1\nlínea 2', status: 'done' }))
  const [before] = await listIdeas(db)
  await deleteIdea(db, before!.id)
  expect(await listIdeas(db)).toEqual([])
  await restoreIdea(db, before!)
  expect(await listIdeas(db)).toEqual([before])
})

describe('import', () => {
  const other = idea({ id: '0193f000-0000-7000-8000-000000000002', title: 'Jira' })

  test('counts how many ideas already exist', async () => {
    await restoreIdea(db, idea())
    expect(await countExisting(db, [idea(), other])).toBe(1)
    expect(await countExisting(db, [])).toBe(0)
  })

  test('adds new ideas and keeps the ones not in the file', async () => {
    await restoreIdea(db, idea())
    expect(await importIdeas(db, [other])).toEqual({ added: 1, updated: 0 })
    expect(await listIdeas(db)).toHaveLength(2)
  })

  test('a newer version in the file replaces the saved one', async () => {
    await restoreIdea(db, idea())
    const newer = idea({ title: 'Riego 2', updatedAt: new Date('2026-12-05T00:00:00Z') })
    expect(await importIdeas(db, [newer])).toEqual({ added: 0, updated: 1 })
    expect((await listIdeas(db))[0]!.title).toBe('Riego 2')
  })

  test('an older version in the file does not replace the saved one', async () => {
    await restoreIdea(db, idea())
    const older = idea({ title: 'Viejo', updatedAt: new Date('2026-11-01T00:00:00Z') })
    expect(await importIdeas(db, [older])).toEqual({ added: 0, updated: 0 })
    expect((await listIdeas(db))[0]!.title).toBe('Riego')
  })
})
