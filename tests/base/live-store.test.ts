import { LeaderChangedError } from '@electric-sql/pglite/worker'
import { afterEach, expect, test, vi } from 'vitest'
import { createLiveStore, retryOnLeaderChange } from '../../src/base/live-store'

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

const stores: { close(): void }[] = []
afterEach(() => stores.splice(0).forEach((s) => s.close()))

test('a change made in one tab shows up in the others', async () => {
  let saved = 0
  const tab = () => {
    const store = createLiveStore(leaderEvents(), async () => saved, (e) => { throw e })
    stores.push(store)
    return store
  }
  const [first, second] = [tab(), tab()]
  expect(first.getSnapshot()).toBeUndefined()
  await vi.waitFor(() => expect(second.getSnapshot()).toBe(0))
  await first.change(async () => { saved = 5 })
  expect(first.getSnapshot()).toBe(5)
  await vi.waitFor(() => expect(second.getSnapshot()).toBe(5))
})

test('reports a failed read', async () => {
  const onError = vi.fn()
  stores.push(createLiveStore(leaderEvents(), () => Promise.reject(new Error('dañada')), onError))
  await vi.waitFor(() => expect(onError).toHaveBeenCalledOnce())
})
