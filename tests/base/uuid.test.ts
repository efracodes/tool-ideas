import { expect, test } from 'vitest'
import { uuidv7 } from '../../src/base/uuid'

test('has the UUIDv7 format and starts with the time', () => {
  const id = uuidv7(0x0193f0001234)
  expect(id).toMatch(/^0193f000-1234-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  expect(uuidv7(0x0193f0001234)).not.toBe(id)
})
