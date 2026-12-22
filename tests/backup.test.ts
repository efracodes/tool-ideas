import { expect, test } from 'vitest'
import { BackupError, createBackup, parseBackup } from '../src/backup'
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
  expect(parseBackup(createBackup([idea], now))).toEqual([idea])
})

test('the backup says which app and version made it', () => {
  expect(JSON.parse(createBackup([], now))).toEqual({
    app: 'tool-ideas', version: 1, exportedAt: '2026-12-22T00:00:00.000Z', ideas: [],
  })
})

test.each([
  ['text that is not JSON', 'hola'],
  ['null', 'null'],
  ['another app', '{"app":"otra","version":1,"ideas":[]}'],
  ['a missing list', '{"app":"tool-ideas","version":1}'],
  ['an invalid id', withIdea({ id: '1' })],
  ['an unknown status', withIdea({ status: 'otro' })],
  ['an invalid date', withIdea({ updatedAt: 'ayer' })],
  ['a title that is not text', withIdea({ title: 5 })],
])('rejects %s', (_name, text) => {
  expect(() => parseBackup(text)).toThrow(BackupError)
})

test('explains that a newer backup needs an updated app', () => {
  expect(() => parseBackup('{"app":"tool-ideas","version":2,"ideas":[]}')).toThrow(/versión más nueva/)
})

test('keeps the newest copy when the file repeats an idea', () => {
  const file = createBackup([{ ...idea, title: 'nuevo', updatedAt: now }, idea], now)
  expect(parseBackup(file).map((i) => i.title)).toEqual(['nuevo'])
})
