import { PGlite } from '@electric-sql/pglite'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { migrate } from '../src/base/database'
import { migrations } from '../src/db/migrations'
import { createStore } from '../src/db/store'
import type { Idea } from '../src/ideas'

let pg: PGlite
const stores: { close(): void }[] = []
beforeEach(async () => {
  pg = await PGlite.create()
  await migrate(pg, migrations)
})
afterEach(async () => {
  stores.splice(0).forEach((s) => s.close())
  await pg.close()
})
function tab() {
  const store = createStore({
    onLeaderChange: () => () => {},
    query: pg.query.bind(pg),
    exec: pg.exec.bind(pg),
    transaction: pg.transaction.bind(pg),
  }, (e) => { throw e })
  stores.push(store)
  return store
}
const titles = (store: ReturnType<typeof createStore>) => store.getSnapshot()?.map((i: Idea) => i.title)

test('a change made in one tab shows up in the others', async () => {
  const [first, second] = [tab(), tab()]
  await vi.waitFor(() => expect([titles(first), titles(second)]).toEqual([[], []]))
  const id = await first.add('Riego')
  expect(titles(first)).toEqual(['Riego'])
  await vi.waitFor(() => expect(titles(second)).toEqual(['Riego']))
  await second.update(id, { title: 'Riego 2' })
  await vi.waitFor(() => expect(titles(first)).toEqual(['Riego 2']))
  await first.remove(id)
  await vi.waitFor(() => expect(titles(second)).toEqual([]))
})
