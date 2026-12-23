import { TOOL } from '../tool'

/** Its message is shown to the person as is. */
export class BackupError extends Error {}

export function createBackup(version: number, data: object, now: Date): string {
  return JSON.stringify({ app: TOOL.id, version, exportedAt: now, ...data }, null, 2)
}

/** Checks that the file is a backup of this tool. What it holds still has to be checked. */
export function openBackup(text: string, version: number): Record<string, unknown> {
  let file: unknown
  try {
    file = JSON.parse(text)
  } catch {
    file = null
  }
  if (!isRecord(file) || file.app !== TOOL.id) {
    throw new BackupError(`El archivo no es un respaldo de ${TOOL.name}.`)
  }
  if (file.version !== version) {
    throw new BackupError(`Este respaldo es de otra versión de ${TOOL.name}. Actualiza la app y vuelve a intentarlo.`)
  }
  return file
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
}

export function parseDate(value: unknown): Date | null {
  const date = typeof value === 'string' ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? date : null
}

export function newestById<T extends { id: string; updatedAt: Date }>(rows: T[]): T[] {
  const newest = new Map<string, T>()
  for (const row of rows) {
    const seen = newest.get(row.id)
    if (!seen || row.updatedAt > seen.updatedAt) newest.set(row.id, row)
  }
  return [...newest.values()]
}
