import { useId, useMemo, useState, type PointerEvent } from 'react'
import { divergingColor, maxAbsFinite } from './colors'
import { ShapeBadge } from './ShapeBadge'
import { TokenChip } from './TokenChip'
import './components.css'

export interface CellRef {
  row: number
  col: number
  /** Index into the flat row-major data. */
  index: number
  value: number
}

interface TensorGridProps {
  data: ArrayLike<number>
  /** [cols] or [rows, cols]. */
  shape: readonly number[]
  label?: string
  /** Tokens labelling the rows, one per row. */
  rowTokens?: readonly string[]
  cellSize?: number
  /** Color scale range; defaults to the grid's largest |value|. Share it to compare grids. */
  maxAbs?: number
  /** Flat indices to outline. */
  highlight?: ReadonlySet<number>
  onHoverCell?: (cell: CellRef | null) => void
}

function formatValue(v: number): string {
  if (v === -Infinity) return '−∞ (masked)'
  return v.toFixed(4).replace('-', '−')
}

/** A tensor drawn as colored cells: blue negative, red positive, hatched when masked. */
export function TensorGrid({ data, shape, label, rowTokens, cellSize = 16, maxAbs, highlight, onHoverCell }: TensorGridProps) {
  const [rows, cols] = shape.length === 1 ? [1, shape[0]] : [shape[0], shape[1]]
  const color = useMemo(() => divergingColor(maxAbs ?? maxAbsFinite(data)), [data, maxAbs])
  const [hovered, setHovered] = useState<CellRef | null>(null)
  const patternId = useId()

  const hover = (cell: CellRef | null) => {
    setHovered(cell)
    onHoverCell?.(cell)
  }
  const onPointerOver = (e: PointerEvent<SVGSVGElement>) => {
    const index = (e.target as SVGElement).dataset.index
    if (index === undefined) return
    const i = Number(index)
    hover({ row: Math.floor(i / cols), col: i % cols, index: i, value: data[i] })
  }

  const cells = []
  for (let i = 0; i < rows * cols; i++) {
    const v = data[i]
    cells.push(
      <rect
        key={i}
        data-index={i}
        x={(i % cols) * cellSize}
        y={Math.floor(i / cols) * cellSize}
        width={cellSize - 1}
        height={cellSize - 1}
        fill={v === -Infinity ? `url(#${CSS.escape(patternId)})` : color(v)}
        className={highlight?.has(i) ? 'cell highlighted' : 'cell'}
      />,
    )
  }

  return (
    <figure className="tensor-grid">
      <figcaption>
        {label && <span className="tensor-grid-label">{label}</span>}
        <ShapeBadge shape={shape} />
      </figcaption>
      <div className="tensor-grid-body">
        {rowTokens && (
          <div className="tensor-grid-rows">
            {rowTokens.map((token, r) => (
              <TokenChip key={r} token={token} position={r} height={cellSize - 1} />
            ))}
          </div>
        )}
        <div className="tensor-grid-cells">
          <svg
            width={cols * cellSize}
            height={rows * cellSize}
            role="img"
            aria-label={`${label ?? 'tensor'} with shape ${shape.join(' by ')}`}
            onPointerOver={onPointerOver}
            onPointerLeave={() => hover(null)}
          >
            <defs>
              <pattern id={patternId} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="4" height="4" fill="#ececf0" />
                <line x1="0" y1="0" x2="0" y2="4" stroke="#b9b9c2" strokeWidth="1.5" />
              </pattern>
            </defs>
            {cells}
          </svg>
          {hovered && (
            <div
              className="tensor-grid-tooltip"
              role="status"
              style={{ left: (hovered.col + 1) * cellSize + 4, top: hovered.row * cellSize - 4 }}
            >
              {shape.length === 1 ? `[${hovered.col}]` : `[${hovered.row}, ${hovered.col}]`} = {formatValue(hovered.value)}
            </div>
          )}
        </div>
      </div>
    </figure>
  )
}
