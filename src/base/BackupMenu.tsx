import { useEffect, useRef, useState } from 'react'
import { TOOL } from '../tool'
import { BackupError } from './backup'

/** What an import will do, shown to the person before doing it. */
export interface Import {
  question: string
  action: string
  /** Returns the message to show when it finishes. */
  run(): Promise<string>
}

interface Props {
  /** The content of the backup file. */
  onExport(now: Date): string
  /** Throws BackupError if the file cannot be used. */
  onImport(text: string): Promise<Import>
  onMessage(text: string): void
  onError(error: unknown): void
}

/** Data lives only in this browser, so every tool needs a way to take it out. */
export function BackupMenu({ onExport, onImport, onMessage, onError }: Props) {
  const [open, setOpen] = useState(false)
  const [incoming, setIncoming] = useState<Import | null>(null)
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

  function exportFile() {
    const now = new Date()
    const url = URL.createObjectURL(new Blob([onExport(now)], { type: 'application/json' }))
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
    Object.assign(document.createElement('a'), { href: url, download: `${TOOL.id.replace(/^tool-/, '')}-${day}.json` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  async function readFile(file: File) {
    try {
      setIncoming(await onImport(await file.text()))
    } catch (error) {
      if (error instanceof BackupError) onMessage(error.message)
      else onError(error)
    }
  }

  async function confirmImport() {
    const { run } = incoming!
    dialog.current?.close()
    onMessage(await run())
  }

  return (
    <div ref={container}>
      <button className="icon" aria-label="Más opciones" aria-expanded={open} onClick={() => setOpen(!open)}>⋯</button>
      {open && (
        <div className="menu" onClick={() => setOpen(false)}>
          <button onClick={exportFile}>Exportar respaldo</button>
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
        <p>{incoming?.question}</p>
        <div>
          <button onClick={() => dialog.current?.close()}>Cancelar</button>
          <button className="primary" onClick={() => confirmImport().catch(onError)}>{incoming?.action}</button>
        </div>
      </dialog>
    </div>
  )
}
