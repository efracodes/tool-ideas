import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { openDatabase } from './db/client'
import { App } from './ui/App'
import './ui/styles.css'

const root = createRoot(document.getElementById('root')!)

root.render(<p className="problem">Abriendo tus ideas…</p>)

openDatabase().then(
  (db) => root.render(<StrictMode><App db={db} /></StrictMode>),
  (error: unknown) => {
    console.error(error)
    root.render(
      <div className="problem">
        <h1>No se pudieron abrir tus ideas</h1>
        <p>
          El browser no permitió usar el almacenamiento local. Si estás en una ventana privada, abre la app en una
          normal. Si no, cierra las otras pestañas de Ideas y recarga.
        </p>
        <button className="primary" onClick={() => location.reload()}>Recargar</button>
      </div>,
    )
  },
)
