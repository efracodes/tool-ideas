import { expect, test } from 'vitest'
import { createSaver } from '../../src/base/saver'

test('saves the first change at once and merges the ones made meanwhile', async () => {
  const saved: object[] = []
  let release = () => {}
  const saver = createSaver<{ title?: string; notes?: string }>((patch) => {
    saved.push(patch)
    return new Promise<void>((resolve) => { release = resolve })
  })
  saver.push({ title: 'a' })
  expect(saved).toEqual([{ title: 'a' }])
  saver.push({ title: 'ab' })
  saver.push({ notes: 'n' })
  saver.push({ title: 'abc' })
  release()
  await Promise.resolve(); await Promise.resolve(); await Promise.resolve()
  expect(saved).toEqual([{ title: 'a' }, { title: 'abc', notes: 'n' }])
  release()
  await saver.idle()
})

test('reports a failed save when waiting for idle and accepts later changes', async () => {
  let fail = true
  const saved: object[] = []
  const saver = createSaver<{ title: string }>(async (patch) => {
    if (fail) throw new Error('disco lleno')
    saved.push(patch)
  })
  saver.push({ title: 'a' })
  await expect(saver.idle()).rejects.toThrow('disco lleno')
  fail = false
  saver.push({ title: 'b' })
  await saver.idle()
  expect(saved).toEqual([{ title: 'b' }])
})
