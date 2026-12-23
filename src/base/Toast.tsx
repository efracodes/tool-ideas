import { useEffect, useState } from 'react'

export interface Message {
  text: string
  undo?: () => void
}

export function useToast() {
  const [message, setMessage] = useState<Message | null>(null)

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), 6000)
    return () => clearTimeout(timer)
  }, [message])

  const toast = (
    <div className="toast" role="status" hidden={!message}>
      {message && <span>{message.text}</span>}
      {message?.undo && (
        <button onClick={() => {
          message.undo!()
          setMessage(null)
        }}>Deshacer</button>
      )}
    </div>
  )
  return [toast, setMessage] as const
}
