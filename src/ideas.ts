import { searchable } from './base/text'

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

export function filterIdeas(ideas: Idea[], status: StatusFilter, query: string): Idea[] {
  const needle = searchable(query.trim())
  return ideas.filter(
    (idea) =>
      (status === 'all' || idea.status === status) && searchable(`${idea.title}\n${idea.notes}`).includes(needle),
  )
}
