import { expect, test } from 'vitest'
import { BackupError, createBackup, isUuid, newestById, openBackup, parseDate } from '../../src/base/backup'
import { TOOL } from '../../src/tool'

const now = new Date('2026-12-22T00:00:00Z')

test('a backup says which tool and version made it, and can be opened', () => {
  expect(openBackup(createBackup(1, { rows: [1] }, now), 1)).toEqual({
    app: TOOL.id, version: 1, exportedAt: '2026-12-22T00:00:00.000Z', rows: [1],
  })
})

test.each([
  ['text that is not JSON', 'hola'],
  ['null', 'null'],
  ['another app', '{"app":"otra","version":1}'],
])('rejects %s', (_name, text) => {
  expect(() => openBackup(text, 1)).toThrow(BackupError)
})

test('explains that another version needs an updated app', () => {
  expect(() => openBackup(createBackup(2, {}, now), 1)).toThrow(/otra versión/)
})

test('checks ids and dates', () => {
  expect([isUuid('0193f000-0000-7000-8000-000000000001'), isUuid('1'), isUuid(1)]).toEqual([true, false, false])
  expect([parseDate(now.toISOString()), parseDate('ayer'), parseDate(5)]).toEqual([now, null, null])
})

test('keeps the newest copy of a repeated row', () => {
  const old = { id: 'a', updatedAt: new Date(1) }
  const recent = { id: 'a', updatedAt: new Date(2) }
  expect(newestById([recent, old])).toEqual([recent])
  expect(newestById([old, recent])).toEqual([recent])
})
