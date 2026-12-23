export const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** For searching without caring about case or accents. */
export const searchable = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
