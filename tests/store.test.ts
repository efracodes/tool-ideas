import { PGlite } from '@electric-sql/pglite'
import { LeaderChangedError } from '@electric-sql/pglite/worker'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { migrate } from '../src/db/repo'
import { createStore, retryOnLeaderChange } from '../src/db/store'
import type { Idea } from '../src/ideas'

/** Stands in for the event PGlite sends when the tab that runs the database closes. */
function leaderEvents() {
  const listeners = new Set<() => void>()
  return {
    onLeaderChange: (cb: () => void) => (listeners.add(cb), () => void listeners.delete(cb)),
    change: () => [...listeners].forEach((cb) => cb()),
    listeners,
  }
}

test('repeats an operation that never answers because its tab was closed', async () => {
  const leader = leaderEvents()
  const run = vi.fn().mockReturnValueOnce(new Promise(() => {})).mockResolvedValueOnce('ok')
  const result = retryOnLeaderChange(leader, run)
  leader.change()
  expect(await result).toBe('ok')
  expect(run).toHaveBeenCalledTimes(2)
  expect(leader.listeners.size).toBe(0)
})

test('repeats an operation rejected by the change, but not other errors', async () => {
  const leader = leaderEvents()
  const run = vi.fn().mockRejectedValueOnce(new LeaderChangedError()).mockResolvedValueOnce('ok')
  expect(await retryOnLeaderChange(leader, run)).toBe('ok')
  await expect(retryOnLeaderChange(leader, () => Promise.reject(new Error('disco lleno')))).rejects.toThrow('disco lleno')
})

let pg: PGlite
const stores: { close(): void }[] = []
beforeEach(async () => {
  pg = await PGlite.create()
  await migrate(pg)
})
afterEach(async () => {
  stores.splice(0).forEach((s) => s.close())
  await pg.close()
})
function tab() {
  const store = createStore({
    ...leaderEvents(),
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
