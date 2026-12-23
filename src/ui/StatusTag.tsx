import type { CSSProperties } from 'react'
import type { Status } from '../ideas'
import { STATUS_LABEL } from './labels'

export const statusColor = (status: Status) => ({ '--c': `var(--${status})` }) as CSSProperties

export function StatusTag({ status }: { status: Status }) {
  return <span className="st" data-status={status} style={statusColor(status)}>{STATUS_LABEL[status]}</span>
}
