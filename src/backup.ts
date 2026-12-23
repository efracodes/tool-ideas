import { BackupError, createBackup, isRecord, isUuid, newestById, openBackup, parseDate } from './base/backup'
import type { Import } from './base/BackupMenu'
import { count } from './base/text'
import type { Store } from './db/store'
import { STATUSES, type Idea, type Status } from './ideas'

const VERSION = 1

export const exportIdeas = (ideas: Idea[], now: Date) => createBackup(VERSION, { ideas }, now)

export function parseIdeas(text: string): Idea[] {
  const { ideas } = openBackup(text, VERSION)
  if (!Array.isArray(ideas)) throw new BackupError('El respaldo está dañado: no tiene la lista de ideas.')
  return newestById(ideas.map(parseIdea))
}

function parseIdea(value: unknown, index: number): Idea {
  if (isRecord(value)) {
    const { id, title, notes, status } = value
    const createdAt = parseDate(value.createdAt)
    const updatedAt = parseDate(value.updatedAt)
    if (
      isUuid(id) && typeof title === 'string' && typeof notes === 'string' &&
      STATUSES.includes(status as Status) && createdAt && updatedAt
    ) {
      return { id: id.toLowerCase(), title, notes, status: status as Status, createdAt, updatedAt }
    }
  }
  throw new BackupError(`El respaldo está dañado: no se pudo leer la idea ${index + 1}. No se importó nada.`)
}

export async function prepareImport(store: Store, text: string): Promise<Import> {
  const ideas = parseIdeas(text)
  if (!ideas.length) throw new BackupError('El respaldo no tiene ideas.')
  const existing = await store.countExisting(ideas)
  const total = count(ideas.length, 'idea', 'ideas')
  return {
    question:
      `El archivo tiene ${total}: ${count(ideas.length - existing, 'nueva', 'nuevas')} y ${existing} que ya ` +
      `${existing === 1 ? 'existe' : 'existen'}. De las repetidas se conserva la versión más reciente. No se borra nada.`,
    action: `Importar ${total}`,
    async run() {
      const { added, updated } = await store.import(ideas)
      return added || updated
        ? `${count(added, 'idea agregada', 'ideas agregadas')} y ${count(updated, 'actualizada', 'actualizadas')}`
        : 'Ya tenías todo lo que hay en el respaldo'
    },
  }
}
