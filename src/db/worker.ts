import { serveDatabase } from '../base/serve-database'
import { migrations } from './migrations'

serveDatabase(migrations)
