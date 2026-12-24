import type { CSSProperties } from 'react'
import { divergingColor } from './colors'

/** A word's numbers as a row of cells: blue below zero, red above. `maxAbs` keeps strips comparable. */
export function NumberStrip({ values, maxAbs, label }: { values: Float32Array; maxAbs: number; label: string }) {
  const color = divergingColor(maxAbs)
  return (
    <span className="number-strip" role="img" aria-label={label}>
      {Array.from(values, (v, i) => (
        <span key={i} style={{ background: color(v), '--i': i } as CSSProperties} title={v.toFixed(2)} />
      ))}
    </span>
  )
}
