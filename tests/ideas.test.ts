import { expect, test } from 'vitest'
import { filterIdeas, type Idea } from '../src/ideas'

const make = (title: string, notes: string, status: Idea['status']): Idea => ({
  id: title, title, notes, status, createdAt: new Date(0), updatedAt: new Date(0),
})
const ideas = [make('Préstamos', 'libros', 'new'), make('Jira', 'Tickets', 'chosen')]
const titles = (list: Idea[]) => list.map((i) => i.title)

test('shows everything without a filter', () => {
  expect(titles(filterIdeas(ideas, 'all', ''))).toEqual(['Préstamos', 'Jira'])
})
test('filters by status', () => {
  expect(titles(filterIdeas(ideas, 'chosen', ''))).toEqual(['Jira'])
})
test('searches titles and notes ignoring case, accents and outer spaces', () => {
  expect(titles(filterIdeas(ideas, 'all', ' PRESTAMOS '))).toEqual(['Préstamos'])
  expect(titles(filterIdeas(ideas, 'all', 'tickets'))).toEqual(['Jira'])
})
test('combines status and search', () => {
  expect(filterIdeas(ideas, 'new', 'jira')).toEqual([])
})
