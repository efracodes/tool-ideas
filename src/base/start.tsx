import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { TOOL } from '../tool'
import { openDatabase, type Database } from './database'
import './brand.css'

/** Opens the database and shows the app, or explains why it could not. */
export function start(databaseWorker: Worker, app: (db: Database, onError: (error: unknown) => void) => ReactNode) {
  const root = createRoot(document.getElementById('root')!)
  root.render(<p className="problem">Abriendo {TOOL.name}…</p>)

  function showProblem(error: unknown) {
    console.error(error)
    root.render(
      <div className="problem">
        <h1>No se pudieron abrir tus datos</h1>
        <p>
          El browser no permitió usar el almacenamiento local. Si estás en una ventana privada, abre la app en una
          normal. Si no, cierra las otras pestañas de {TOOL.name} y recarga.
        </p>
        <button className="primary" onClick={() => location.reload()}>Recargar</button>
      </div>,
    )
  }

  openDatabase(databaseWorker).then((db) => root.render(<StrictMode>{app(db, showProblem)}</StrictMode>), showProblem)
}
