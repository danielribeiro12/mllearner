import type { CSSProperties, ReactNode } from 'react'
import { divergingColor, maxAbsFinite } from '../../components/colors'
import { formatNum } from '../../components/display'

interface NumberCellsProps {
  label: ReactNode
  values: readonly number[]
  /** How many cells are shown; the rest wait. */
  shown?: number
  /** The cell being worked on. */
  active?: number
}

/** A row of numbers you can read: colored cells with the value inside. */
export function NumberCells({ label, values, shown = values.length, active }: NumberCellsProps) {
  const max = maxAbsFinite(values)
  const color = divergingColor(max)
  return (
    <div className="j-cells-row">
      <span className="j-cells-label">{label}</span>
      <div className="j-cells" style={{ '--n': values.length } as CSSProperties}>
        {values.map((v, i) => (
          <span key={i} className={`j-cell${i < shown ? '' : ' waiting'}${i === active ? ' active' : ''}${Math.abs(v) > 0.6 * max ? ' strong' : ''}`} style={{ background: i < shown ? color(v) : undefined }}>
            {i < shown ? formatNum(v) : ''}
          </span>
        ))}
      </div>
    </div>
  )
}
