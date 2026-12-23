import type { Database } from '../base/database'
import { createLiveStore } from '../base/live-store'
import { uuidv7 } from '../base/uuid'
import type { Idea } from '../ideas'
import { addIdea, countExisting, deleteIdea, importIdeas, listIdeas, updateIdea, type IdeaPatch } from './repo'

export function createStore(
  db: Pick<Database, 'query' | 'exec' | 'transaction' | 'onLeaderChange'>,
  onError: (error: unknown) => void,
) {
  const { change, query, ...live } = createLiveStore(db, () => listIdeas(db), onError)
  return {
    ...live,
    async add(title: string) {
      const id = uuidv7()
      await change(() => addIdea(db, id, title))
      return id
    },
    update: (id: string, patch: IdeaPatch) => change(() => updateIdea(db, id, patch)),
    remove: (id: string) => change(() => deleteIdea(db, id)),
    import: (incoming: Idea[]) => change(() => importIdeas(db, incoming)),
    countExisting: (incoming: Idea[]) => query(() => countExisting(db, incoming)),
  }
}

export type Store = ReturnType<typeof createStore>
