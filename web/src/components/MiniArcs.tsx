import type { Trace } from '../engine'
import { tokenColor } from './colors'
import { rowOf } from './display'

interface MiniArcsProps {
  trace: Trace
  scope: string
  /** The word whose links are drawn. */
  selected: number
}

const W = 150
const H = 66

/** Attention at a glance: a dot per word, and the selected word's links to earlier ones. */
export function MiniArcs({ trace, scope, selected }: MiniArcsProps) {
  const T = trace.tokens.length
  const step = T > 1 ? Math.min(30, (W - 14) / (T - 1)) : 0
  const x = (i: number) => (W - step * (T - 1)) / 2 + i * step
  const mid = H / 2
  return (
    <svg className="mini-arcs" viewBox={`0 0 ${W} ${H}`} aria-hidden>
      {([-1, 1] as const).map((dir, head) => {
        const row = rowOf(trace.get(`${scope}.head.${head}.weights`).data, T, selected)
        return Array.from({ length: selected }, (_, k) => {
          const rise = mid + dir * (6 + ((H / 2 - 8) * (selected - k)) / Math.max(1, T - 1)) * (4 / 3)
          return (
            <path key={`${head}-${k}`} d={`M${x(selected)} ${mid}C${x(selected)} ${rise} ${x(k)} ${rise} ${x(k)} ${mid}`} style={{ stroke: tokenColor(k), strokeWidth: 0.5 + 4 * row[k], opacity: 0.15 + 0.85 * Math.sqrt(row[k]) }} />
          )
        })
      })}
      {trace.tokens.map((_, i) => (
        <circle key={i} cx={x(i)} cy={mid} r={i === selected ? 5 : 3.5} fill={tokenColor(i)} stroke="#fff" />
      ))}
    </svg>
  )
}
