import { STATUSES, type Idea, type Status } from './ideas'

const APP = 'tool-ideas'
const VERSION = 1
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

/** Its message is shown to the person as is. */
export class BackupError extends Error {}

export function createBackup(ideas: Idea[], now: Date): string {
  return JSON.stringify({ app: APP, version: VERSION, exportedAt: now, ideas }, null, 2)
}

export function parseBackup(text: string): Idea[] {
  let file: unknown
  try {
    file = JSON.parse(text)
  } catch {
    throw new BackupError('El archivo no es un respaldo de Ideas.')
  }
  if (!isRecord(file) || file.app !== APP || !Array.isArray(file.ideas)) {
    throw new BackupError('El archivo no es un respaldo de Ideas.')
  }
  if (file.version !== VERSION) {
    throw new BackupError('Este respaldo es de una versión más nueva de Ideas. Actualiza la app y vuelve a intentarlo.')
  }

  const newest = new Map<string, Idea>()
  for (const idea of file.ideas.map(parseIdea)) {
    const seen = newest.get(idea.id)
    if (!seen || idea.updatedAt > seen.updatedAt) newest.set(idea.id, idea)
  }
  return [...newest.values()]
}

function parseIdea(value: unknown, index: number): Idea {
  if (isRecord(value)) {
    const { id, title, notes, status } = value
    const createdAt = parseDate(value.createdAt)
    const updatedAt = parseDate(value.updatedAt)
    if (
      typeof id === 'string' && UUID.test(id) &&
      typeof title === 'string' && typeof notes === 'string' &&
      STATUSES.includes(status as Status) && createdAt && updatedAt
    ) {
      return { id: id.toLowerCase(), title, notes, status: status as Status, createdAt, updatedAt }
    }
  }
  throw new BackupError(`El respaldo está dañado: no se pudo leer la idea ${index + 1}. No se importó nada.`)
}

function parseDate(value: unknown): Date | null {
  const date = typeof value === 'string' ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? date : null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
