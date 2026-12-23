import { LeaderChangedError } from '@electric-sql/pglite/worker'
import { TOOL } from '../tool'
import type { Database } from './database'

type Leader = Pick<Database, 'onLeaderChange'>

/**
 * One tab runs the database for all of them. If it closes in the middle of an
 * operation, that operation fails or never answers, and another tab takes over.
 * This repeats it there, so `run` must be safe to repeat.
 */
export async function retryOnLeaderChange<T>(leader: Leader, run: () => Promise<T>): Promise<T> {
  for (;;) {
    let stopListening = () => {}
    const leaderChanged = new Promise<null>((resolve) => {
      stopListening = leader.onLeaderChange(() => resolve(null))
    })
    try {
      const done = await Promise.race([run().then((value) => ({ value })), leaderChanged])
      if (done) return done.value
    } catch (error) {
      if (!(error instanceof LeaderChangedError)) throw error
    } finally {
      stopListening()
    }
  }
}

/** What `read` returns, in memory and up to date in every open tab. Use it with useSyncExternalStore. */
export function createLiveStore<T>(db: Leader, read: () => Promise<T>, onError: (error: unknown) => void) {
  const channel = new BroadcastChannel(`${TOOL.id}-changes`)
  const listeners = new Set<() => void>()
  let snapshot: T | undefined
  let lastRead = 0

  async function refresh() {
    const current = ++lastRead
    const value = await retryOnLeaderChange(db, read)
    if (current !== lastRead) return // a later read has newer data
    snapshot = value
    listeners.forEach((notify) => notify())
  }

  channel.onmessage = () => void refresh().catch(onError)
  void refresh().catch(onError)

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    /** Undefined until the first read. */
    getSnapshot: () => snapshot,
    /** Writes, and updates every tab. It can run twice, so it must be safe to repeat. */
    async change<R>(run: () => Promise<R>): Promise<R> {
      const result = await retryOnLeaderChange(db, run)
      channel.postMessage('changed')
      await refresh()
      return result
    },
    /** Reads something that is not in the snapshot. */
    query: <R>(run: () => Promise<R>) => retryOnLeaderChange(db, run),
    close: () => channel.close(),
  }
}
