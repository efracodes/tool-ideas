import { useEffect, useRef, useState } from 'react'
import { BackupError, createBackup, parseBackup } from '../backup'
import type { Database } from '../db/client'
import { countExisting, importIdeas, listIdeas } from '../db/repo'
import type { Idea } from '../ideas'
import { count } from './labels'

interface Props {
  db: Database
  onMessage(text: string): void
  onError(error: unknown): void
}

export function BackupMenu({ db, onMessage, onError }: Props) {
  const [open, setOpen] = useState(false)
  const [incoming, setIncoming] = useState<{ ideas: Idea[]; existing: number } | null>(null)
  const container = useRef<HTMLDivElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!open) return
    const closeOutside = (e: PointerEvent) => {
      if (!container.current?.contains(e.target as Node)) setOpen(false)
    }
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  useEffect(() => {
    if (incoming) dialog.current?.showModal()
  }, [incoming])

  async function exportFile() {
    const now = new Date()
    const url = URL.createObjectURL(new Blob([createBackup(await listIdeas(db), now)], { type: 'application/json' }))
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
    Object.assign(document.createElement('a'), { href: url, download: `ideas-${day}.json` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  async function readFile(file: File) {
    try {
      const ideas = parseBackup(await file.text())
      if (!ideas.length) return onMessage('El respaldo no tiene ideas.')
      setIncoming({ ideas, existing: await countExisting(db, ideas) })
    } catch (error) {
      if (error instanceof BackupError) onMessage(error.message)
      else onError(error)
    }
  }

  async function confirmImport() {
    const { ideas } = incoming!
    dialog.current?.close()
    const { added, updated } = await importIdeas(db, ideas)
    onMessage(
      added || updated
        ? `${count(added, 'idea agregada', 'ideas agregadas')} y ${count(updated, 'actualizada', 'actualizadas')}`
        : 'Ya tenías todo lo que hay en el respaldo',
    )
  }

  const total = incoming?.ideas.length ?? 0
  const existing = incoming?.existing ?? 0
  return (
    <div ref={container}>
      <button className="icon" aria-label="Más opciones" aria-expanded={open} onClick={() => setOpen(!open)}>⋯</button>
      {open && (
        <div className="menu" onClick={() => setOpen(false)}>
          <button onClick={() => exportFile().catch(onError)}>Exportar respaldo</button>
          <button onClick={() => fileInput.current?.click()}>Importar respaldo</button>
        </div>
      )}
      <input ref={fileInput} type="file" accept=".json,application/json" aria-label="Archivo de respaldo" hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = '' // lets the same file be chosen again
          if (file) void readFile(file)
        }} />
      <dialog ref={dialog} aria-labelledby="import-title" onClose={() => setIncoming(null)}>
        <h2 id="import-title">Importar respaldo</h2>
        <p>
          El archivo tiene {count(total, 'idea', 'ideas')}: {count(total - existing, 'nueva', 'nuevas')} y{' '}
          {existing} que ya {existing === 1 ? 'existe' : 'existen'}. De las repetidas se conserva la versión más
          reciente. No se borra nada.
        </p>
        <div>
          <button onClick={() => dialog.current?.close()}>Cancelar</button>
          <button className="primary" onClick={() => confirmImport().catch(onError)}>
            Importar {count(total, 'idea', 'ideas')}
          </button>
        </div>
      </dialog>
    </div>
  )
}
