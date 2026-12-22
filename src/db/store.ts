import { LeaderChangedError, type PGliteWorker } from '@electric-sql/pglite/worker'
import type { Idea } from '../ideas'
import { uuidv7 } from '../uuid'
import { addIdea, countExisting, deleteIdea, importIdeas, listIdeas, updateIdea, type IdeaPatch } from './repo'

type Leader = Pick<PGliteWorker, 'onLeaderChange'>
type StoreDatabase = Leader & Pick<PGliteWorker, 'query' | 'exec' | 'transaction'>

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

/** The ideas in memory, kept equal to the database in every open tab. */
export function createStore(db: StoreDatabase, onError: (error: unknown) => void) {
  const channel = new BroadcastChannel('tool-ideas-changes')
  const listeners = new Set<() => void>()
  let ideas: Idea[] | undefined
  let lastRead = 0

  async function refresh() {
    const read = ++lastRead
    const rows = await retryOnLeaderChange(db, () => listIdeas(db))
    if (read !== lastRead) return // a later read has newer data
    ideas = rows
    listeners.forEach((notify) => notify())
  }

  async function change<T>(run: () => Promise<T>): Promise<T> {
    const result = await retryOnLeaderChange(db, run)
    channel.postMessage('changed')
    await refresh()
    return result
  }

  channel.onmessage = () => void refresh().catch(onError)
  void refresh().catch(onError)

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    /** Undefined until the first read. */
    getSnapshot: () => ideas,
    async add(title: string) {
      const id = uuidv7()
      await change(() => addIdea(db, id, title))
      return id
    },
    update: (id: string, patch: IdeaPatch) => change(() => updateIdea(db, id, patch)),
    remove: (id: string) => change(() => deleteIdea(db, id)),
    import: (incoming: Idea[]) => change(() => importIdeas(db, incoming)),
    countExisting: (incoming: Idea[]) => retryOnLeaderChange(db, () => countExisting(db, incoming)),
    close: () => channel.close(),
  }
}

export type Store = ReturnType<typeof createStore>
