import { start } from './base/start'
import { createStore } from './db/store'
import { App } from './ui/App'
import './ui/styles.css'

start(new Worker(new URL('./db/worker.ts', import.meta.url), { type: 'module' }), (db, onError) => (
  <App store={createStore(db, onError)} />
))
