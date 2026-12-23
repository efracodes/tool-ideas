import { expect, test } from 'vitest'
import { exportIdeas, parseIdeas } from '../src/backup'
import { BackupError } from '../src/base/backup'
import type { Idea } from '../src/ideas'

const idea: Idea = {
  id: '0193f000-0000-7000-8000-000000000001',
  title: 'Riego "fácil"',
  notes: 'a\nb',
  status: 'chosen',
  createdAt: new Date('2026-12-01T10:00:00.123Z'),
  updatedAt: new Date('2026-12-02T10:00:00.456Z'),
}
const now = new Date('2026-12-22T00:00:00Z')
const withIdea = (over: object) =>
  JSON.stringify({ app: 'tool-ideas', version: 1, ideas: [{ ...JSON.parse(JSON.stringify(idea)), ...over }] })

test('a backup restores the same ideas', () => {
  expect(parseIdeas(exportIdeas([idea], now))).toEqual([idea])
})

test('the backup says which app and version made it', () => {
  expect(JSON.parse(exportIdeas([], now))).toEqual({
    app: 'tool-ideas', version: 1, exportedAt: '2026-12-22T00:00:00.000Z', ideas: [],
  })
})

test.each([
  ['a missing list', '{"app":"tool-ideas","version":1}'],
  ['an invalid id', withIdea({ id: '1' })],
  ['an unknown status', withIdea({ status: 'otro' })],
  ['an invalid date', withIdea({ updatedAt: 'ayer' })],
  ['a title that is not text', withIdea({ title: 5 })],
])('rejects %s', (_name, text) => {
  expect(() => parseIdeas(text)).toThrow(BackupError)
})

test('keeps the newest copy when the file repeats an idea', () => {
  const file = exportIdeas([{ ...idea, title: 'nuevo', updatedAt: now }, idea], now)
  expect(parseIdeas(file).map((i) => i.title)).toEqual(['nuevo'])
})
