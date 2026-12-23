import type { ReactNode } from 'react'
import { TOOL } from '../tool'

/** The efra.codes mask. Without the face for small sizes, as in the wordmark. */
export function Mask({ face = true }: { face?: boolean }) {
  return (
    <svg className="mask" viewBox="7 11 21.5 43" aria-hidden="true">
      <polygon points="8,26 11,12 17,24" fill="#c83b2c" />
      <polygon points="26,26 23,12 17,24" fill="#edb333" />
      <polygon points="16,40.5 27.5,53 22.5,38.5" fill="#c83b2c" />
      <circle cx="17" cy="34" r="9" fill="var(--ink)" />
      {face && (
        <g fill="var(--bg)">
          <circle cx="13.8" cy="31.2" r="2.1" />
          <circle cx="20.2" cy="31.2" r="2.1" />
          <polygon points="11.4,36.2 22.6,36.2 21,41 18.4,37.6 15.6,41 13,37.6" />
        </g>
      )}
    </svg>
  )
}

/** Goes at the top. The children are the actions on the right. */
export function Header({ children }: { children?: ReactNode }) {
  return (
    <header>
      <div className="brand"><Mask /><h1>{TOOL.name}</h1></div>
      {children}
    </header>
  )
}

/** Every tool links to the website and to its own code. */
export function Credit() {
  return (
    <footer className="credit">
      <div>
        <a className="word" href="https://efra.codes/" target="_blank" rel="noopener" aria-label="efra.codes">
          efra<Mask face={false} />codes
        </a>
        <a className="code" href={`https://github.com/efracodes/${TOOL.id}`} target="_blank" rel="noopener">Código en GitHub</a>
      </div>
    </footer>
  )
}
