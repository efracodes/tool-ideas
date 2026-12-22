export const STATUSES = ['new', 'chosen', 'done', 'discarded'] as const
export type Status = (typeof STATUSES)[number]

export interface Idea {
  id: string
  title: string
  notes: string
  status: Status
  createdAt: Date
  updatedAt: Date
}

export type StatusFilter = Status | 'all'

const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function filterIdeas(ideas: Idea[], status: StatusFilter, query: string): Idea[] {
  const needle = normalize(query.trim())
  return ideas.filter(
    (idea) =>
      (status === 'all' || idea.status === status) && normalize(`${idea.title}\n${idea.notes}`).includes(needle),
  )
}
