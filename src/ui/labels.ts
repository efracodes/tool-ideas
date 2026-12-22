import type { Status } from '../ideas'

export const STATUS_LABEL: Record<Status, string> = {
  new: 'Nueva', chosen: 'Elegida', done: 'Hecha', discarded: 'Descartada',
}
export const FILTER_LABEL: Record<Status, string> = {
  new: 'Nuevas', chosen: 'Elegidas', done: 'Hechas', discarded: 'Descartadas',
}

export const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
