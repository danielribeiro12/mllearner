import { formatPct } from './display'
import './components.css'

export interface ProbItem {
  label: string
  p: number
}

/** Horizontal probability bars, largest first as given. */
export function ProbBars({ items, width = 220 }: { items: readonly ProbItem[]; width?: number }) {
  const max = Math.max(...items.map((i) => i.p), 1e-9)
  return (
    <ol className="prob-bars">
      {items.map((item, n) => (
        <li key={item.label}>
          <span className="prob-label">{item.label}</span>
          <span className="prob-track" style={{ width }}>
            <span className={n === 0 ? 'prob-fill top' : 'prob-fill'} style={{ width: (item.p / max) * width }} />
          </span>
          <span className="prob-value">{formatPct(item.p)}</span>
        </li>
      ))}
    </ol>
  )
}
