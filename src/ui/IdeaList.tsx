import { Mask } from '../base/Brand'
import { STATUSES, type Idea, type StatusFilter } from '../ideas'
import { FILTER_LABEL } from './labels'
import { StatusTag } from './StatusTag'

interface FiltersProps {
  ideas: Idea[]
  status: StatusFilter
  query: string
  onStatus(status: StatusFilter): void
  onQuery(query: string): void
}

export function Filters({ ideas, status, query, onStatus, onQuery }: FiltersProps) {
  const options: { value: StatusFilter; label: string; count: number }[] = [
    { value: 'all', label: 'Todas', count: ideas.length },
    ...STATUSES.map((value) => ({
      value, label: FILTER_LABEL[value], count: ideas.filter((idea) => idea.status === value).length,
    })),
  ]
  return (
    <>
      <input className="search" type="search" aria-label="Buscar ideas" placeholder="Buscar en títulos y notas"
        value={query} onChange={(e) => onQuery(e.target.value)} />
      <div className="filters" role="group" aria-label="Filtrar por estado">
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={status === o.value} onClick={() => onStatus(o.value)}>
            {o.label} {o.count}
          </button>
        ))}
      </div>
    </>
  )
}

interface ListProps {
  ideas: Idea[]
  selectedId: string | null
  isFiltered: boolean
  onSelect(id: string): void
}

export function IdeaList({ ideas, selectedId, isFiltered, onSelect }: ListProps) {
  if (!ideas.length) {
    return (
      <div className="empty">
        {!isFiltered && <Mask />}
        <b>{isFiltered ? 'No hay resultados' : 'Anota tu primera idea'}</b>
        {isFiltered ? 'Prueba con otra búsqueda o estado.' : 'Basta con una línea. Las notas pueden esperar.'}
      </div>
    )
  }
  return (
    <ul>
      {ideas.map((idea) => (
        <li key={idea.id}>
          <button className={idea.status === 'discarded' ? 'off' : undefined}
            aria-current={idea.id === selectedId} onClick={() => onSelect(idea.id)}>
            <span className="row"><b>{idea.title.trim() || 'Sin título'}</b><StatusTag status={idea.status} /></span>
            <span className="sub">{idea.notes.trim().split('\n')[0]}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
