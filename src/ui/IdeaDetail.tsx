import { useMemo, useState } from 'react'
import { createSaver } from '../base/saver'
import type { IdeaPatch } from '../db/repo'
import { STATUSES, type Idea } from '../ideas'
import { StatusTag, statusColor } from './StatusTag'

interface Props {
  idea: Idea
  onSave(patch: IdeaPatch): Promise<unknown>
  onError(error: unknown): void
  onDelete(): void
  onBack(): void
}

const formatDate = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' })

/** Render it with key={idea.id}: what is being typed belongs to one idea. */
export function IdeaDetail({ idea, onSave, onError, onDelete, onBack }: Props) {
  const saver = useMemo(() => createSaver<IdeaPatch>(onSave), [])
  const [typing, setTyping] = useState<{ field: 'title' | 'notes'; text: string } | null>(null)

  // The focused field shows what is being typed. Otherwise fields show what is
  // saved, so a change made in another tab is never overwritten by old text.
  const field = (name: 'title' | 'notes') => ({
    value: typing?.field === name ? typing.text : idea[name],
    onFocus: () => setTyping({ field: name, text: idea[name] }),
    onChange: (e: { target: { value: string } }) => {
      setTyping({ field: name, text: e.target.value })
      saver.push({ [name]: e.target.value })
      saver.idle().catch(onError)
    },
    onBlur: () => {
      const done = () => setTyping((now) => (now?.field === name ? null : now))
      saver.idle().then(done, () => {}) // a failed save keeps the text on screen
    },
  })

  return (
    <>
      <button className="back" onClick={onBack}>‹ Ideas</button>
      <input className="title" aria-label="Título" placeholder="Sin título" autoComplete="off" {...field('title')} />
      <div className="seg" role="group" aria-label="Estado">
        {STATUSES.map((status) => (
          <button key={status} aria-pressed={idea.status === status} style={statusColor(status)}
            onClick={() => onSave({ status }).catch(onError)}>
            <StatusTag status={status} />
          </button>
        ))}
      </div>
      <label htmlFor="notes">Notas</label>
      <textarea id="notes" placeholder="Detalles, enlaces o la ficha de tool-idea" {...field('notes')} />
      <div className="foot">
        <span>Creada el {formatDate.format(idea.createdAt)}. Se guarda sola.</span>
        <button className="del" onClick={() => saver.idle().then(onDelete, onError)}>Borrar</button>
      </div>
    </>
  )
}
