/**
 * Saves changes one at a time. Changes made while a save is running are merged
 * into the next one, so typing never queues one write per key.
 */
export function createSaver<P extends object>(save: (patch: P) => Promise<unknown>) {
  let pending: P | null = null
  let running: Promise<void> | null = null

  async function drain() {
    try {
      while (pending) {
        const patch = pending
        pending = null
        await save(patch)
      }
    } finally {
      running = null
    }
  }

  return {
    push(patch: P) {
      pending = { ...pending, ...patch }
      if (!running) {
        running = drain()
        running.catch(() => {}) // idle() reports it
      }
    },
    /** Resolves when everything is saved, and rejects if the current save fails. */
    async idle() {
      await running
    },
  }
}
