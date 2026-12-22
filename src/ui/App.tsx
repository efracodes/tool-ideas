import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type { Database } from '../db/client'
import { addIdea, deleteIdea, restoreIdea, updateIdea } from '../db/repo'
import { filterIdeas, type Idea, type StatusFilter } from '../ideas'
import { BackupMenu } from './BackupMenu'
import { IdeaDetail } from './IdeaDetail'
import { Filters, IdeaList } from './IdeaList'
import { useIdeas } from './useIdeas'

interface Toast {
  text: string
  undo?: () => void
}

export function App({ db }: { db: Database }) {
  const [draft, setDraft] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isDetailOpen, setDetailOpen] = useState(false) // only matters on narrow screens
  const [toast, setToast] = useState<Toast | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(timer)
  }, [toast])

  const showError = useCallback((error: unknown) => {
    console.error(error)
    setToast({ text: 'No se pudo guardar el cambio. Exporta un respaldo y recarga la app.' })
  }, [])

  const ideas = useIdeas(db, showError)
  if (!ideas) return <p className="problem">Abriendo tus ideas…</p>

  const visible = filterIdeas(ideas, status, query)
  const selected = ideas.find((idea) => idea.id === selectedId)

  async function add(e: FormEvent) {
    e.preventDefault()
    if (!draft.trim()) return
    const title = draft
    setDraft('')
    try {
      const idea = await addIdea(db, title)
      setSelectedId(idea.id)
      setStatus('all')
      setQuery('')
      // Asks the browser not to evict the data when it runs low on space.
      void navigator.storage?.persist?.()
    } catch (error) {
      setDraft((now) => now || title)
      showError(error)
    }
  }

  async function remove(idea: Idea) {
    await deleteIdea(db, idea.id)
    setSelectedId(null)
    setDetailOpen(false)
    setToast({
      text: 'Idea borrada',
      undo: () => restoreIdea(db, idea).then(() => setSelectedId(idea.id), showError),
    })
  }

  return (
    <>
      <div className={isDetailOpen && selected ? 'app open' : 'app'}>
        <section className="list" aria-label="Lista de ideas">
          <header>
            <h1>Ideas</h1>
            <BackupMenu db={db} onMessage={(text) => setToast({ text })} onError={showError} />
          </header>
          <form className="new" onSubmit={add}>
            <input aria-label="Nueva idea" placeholder="Escribe una idea" autoComplete="off"
              value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button className="primary">Guardar</button>
          </form>
          {ideas.length > 0 && (
            <Filters ideas={ideas} status={status} query={query} onStatus={setStatus} onQuery={setQuery} />
          )}
          <IdeaList ideas={visible} selectedId={selectedId} isFiltered={ideas.length > 0}
            onSelect={(id) => {
              setSelectedId(id)
              setDetailOpen(true)
            }} />
        </section>
        <section className="detail" aria-label="Detalle de la idea">
          {selected ? (
            <IdeaDetail key={selected.id} idea={selected} onSave={(patch) => updateIdea(db, selected.id, patch)}
              onError={showError} onDelete={() => remove(selected).catch(showError)}
              onBack={() => setDetailOpen(false)} />
          ) : (
            <p className="none">
              {ideas.length ? 'Elige una idea para ver sus notas.' : 'Aquí verás las notas de cada idea.'}
            </p>
          )}
        </section>
      </div>
      <div className="toast" role="status" hidden={!toast}>
        {toast && <span>{toast.text}</span>}
        {toast?.undo && (
          <button onClick={() => {
            toast.undo!()
            setToast(null)
          }}>Deshacer</button>
        )}
      </div>
    </>
  )
}
