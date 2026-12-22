import { useEffect, useState } from 'react'
import type { Database } from '../db/client'
import { LIST_IDEAS } from '../db/repo'
import type { Idea } from '../ideas'

/** The saved ideas, updated when any tab changes them. Undefined until the first read. */
export function useIdeas(db: Database, onError: (error: unknown) => void): Idea[] | undefined {
  const [ideas, setIdeas] = useState<Idea[]>()

  useEffect(() => {
    let current = 0

    async function subscribe() {
      const attempt = ++current
      try {
        const subscription = await db.live.query<Idea>(LIST_IDEAS, [], (result) => {
          if (attempt === current) setIdeas(result.rows)
        })
        if (attempt !== current) void subscription.unsubscribe().catch(() => {})
        else unsubscribe = () => void subscription.unsubscribe().catch(() => {})
      } catch (error) {
        if (attempt === current) onError(error)
      }
    }

    let unsubscribe = () => {}
    void subscribe()
    // When the tab that runs the database closes, another one opens it again and
    // the subscriptions made on the old connection are gone.
    const stopListening = db.onLeaderChange(() => void subscribe())

    return () => {
      current = -1
      stopListening()
      unsubscribe()
    }
  }, [db, onError])

  return ideas
}
