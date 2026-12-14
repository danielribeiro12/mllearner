import { useId, useMemo, useState, type PointerEvent, type ReactNode } from 'react'
import { displayProvenance } from '../engine'
import { useHoverStore } from '../store/hoverStore'
import { divergingColor, maxAbsFinite, tokenColor } from './colors'
import { ShapeBadge } from './ShapeBadge'
import { TokenChip } from './TokenChip'
import { useTraceContext } from './traceContext'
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
  label?: ReactNode
  /**
   * The trace event these cells are, laid out as traced (not transposed).
   * Enables provenance: hovering a cell highlights its sources in other grids,
   * and this grid highlights its own cells that feed the hovered one.
   */
  traceId?: string
  /** Tokens labelling the rows (colored by position). */
  rowTokens?: readonly string[]
  /** Plain row labels, e.g. vocabulary words. */
  rowLabels?: readonly string[]
  /** Tokens labelling the columns (colored by position), e.g. the keys of an attention matrix. */
  colTokens?: readonly string[]
  /** Plain column labels. */
  colLabels?: readonly string[]
  cellSize?: number
  /** Color scale range; defaults to the grid's largest |value|. Share it to compare grids. */
  maxAbs?: number
  /** Flat indices to outline. */
  highlight?: ReadonlySet<number>
  /** Whole rows to outline. */
  highlightRows?: ReadonlySet<number>
  /** Whole columns to outline. */
  highlightCols?: ReadonlySet<number>
  /** Column indices after which to draw a divider (e.g. between attention heads). */
  colDividers?: readonly number[]
  onHoverCell?: (cell: CellRef | null) => void
  onCellClick?: (cell: CellRef) => void
  /** Extra class on the cells' SVG, for timelines to target. */
  cellsClassName?: string
}

function formatValue(v: number): string {
  if (v === -Infinity) return '−∞ (masked)'
  return v.toFixed(4).replace('-', '−')
}

/** "block.0.attn.q.weight" → "q.weight", "block.0.attn.head.1.k" → "head.1.k": enough to name a source in a tooltip. */
function shortName(id: string): string {
  const parts = id.split('.')
  const n = /^\d+$/.test(parts.at(-2) ?? '') ? 3 : 2
  return parts.slice(-n).join('.')
}

const COL_HEADER = 46

/** A tensor drawn as colored cells: blue negative, red positive, hatched when masked. */
export function TensorGrid({
  data, shape, label, traceId, rowTokens, rowLabels, colTokens, colLabels, cellSize = 16, maxAbs,
  highlight, highlightRows, highlightCols, colDividers, onHoverCell, onCellClick, cellsClassName,
}: TensorGridProps) {
  const [rows, cols] = shape.length === 1 ? [1, shape[0]] : [shape[0], shape[1]]
  const color = useMemo(() => divergingColor(maxAbs ?? maxAbsFinite(data)), [data, maxAbs])
  const [hovered, setHovered] = useState<CellRef | null>(null)
  const patternId = useId()
  const header = colTokens || colLabels ? COL_HEADER : 0
  const labelFont = Math.max(8, Math.min(11, cellSize - 2))

  const trace = useTraceContext()
  const globalHover = useHoverStore((s) => s.hovered)
  const setGlobalHover = useHoverStore((s) => s.setHovered)
  // Cells of this grid that feed the cell hovered anywhere on the page.
  const sourceCells = useMemo(() => {
    if (!trace || !traceId || !globalHover || globalHover.id === traceId) return null
    const mine = displayProvenance(trace, globalHover.id, globalHover.index).find((s) => s.id === traceId)
    return mine ? new Set(mine.indices) : null
  }, [trace, traceId, globalHover])
  const hoveredSources = useMemo(
    () => (trace && traceId && hovered ? displayProvenance(trace, traceId, hovered.index) : []),
    [trace, traceId, hovered],
  )

  const hover = (cell: CellRef | null) => {
    setHovered(cell)
    onHoverCell?.(cell)
    if (traceId) setGlobalHover(cell ? { id: traceId, index: cell.index } : null)
  }
  const cellAt = (target: EventTarget): CellRef | null => {
    const index = (target as SVGElement).dataset.index
    if (index === undefined) return null
    const i = Number(index)
    return { row: Math.floor(i / cols), col: i % cols, index: i, value: data[i] }
  }
  const onPointerOver = (e: PointerEvent<SVGSVGElement>) => {
    const cell = cellAt(e.target)
    if (cell) hover(cell)
  }

  const cells = []
  for (let i = 0; i < rows * cols; i++) {
    const v = data[i]
    const classes = ['cell']
    if (highlight?.has(i)) classes.push('highlighted')
    if (sourceCells?.has(i)) classes.push('source')
    cells.push(
      <rect
        key={i}
        data-index={i}
        x={(i % cols) * cellSize}
        y={header + Math.floor(i / cols) * cellSize}
        width={cellSize - 1}
        height={cellSize - 1}
        fill={v === -Infinity ? `url(#${CSS.escape(patternId)})` : color(v)}
        className={classes.join(' ')}
      />,
    )
  }
  const colNames = colTokens ?? colLabels

  return (
    <figure className="tensor-grid">
      <figcaption>
        {label && <span className="tensor-grid-label">{label}</span>}
        <ShapeBadge shape={shape} />
      </figcaption>
      <div className="tensor-grid-body">
        {(rowTokens || rowLabels) && (
          <div className="tensor-grid-rows" style={{ paddingTop: header }}>
            {rowTokens?.map((token, r) => <TokenChip key={r} token={token} position={r} height={cellSize - 1} />)}
            {rowLabels?.map((text, r) => (
              <span key={r} className="tensor-grid-rowlabel" style={{ height: cellSize - 1, fontSize: labelFont }}>
                {text}
              </span>
            ))}
          </div>
        )}
        <div className="tensor-grid-cells">
          <svg
            width={cols * cellSize}
            height={header + rows * cellSize}
            role="img"
            aria-label={`tensor with shape ${shape.join(' by ')}`}
            className={[cellsClassName, onCellClick ? 'clickable-cells' : ''].filter(Boolean).join(' ') || undefined}
            onPointerOver={onPointerOver}
            onPointerLeave={() => hover(null)}
            onClick={(e) => {
              const cell = cellAt(e.target)
              if (cell && onCellClick) onCellClick(cell)
            }}
            overflow="visible"
          >
            <defs>
              <pattern id={patternId} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="4" height="4" fill="#ececf0" />
                <line x1="0" y1="0" x2="0" y2="4" stroke="#b9b9c2" strokeWidth="1.5" />
              </pattern>
            </defs>
            {colNames?.map((name, c) => (
              <text
                key={c}
                className="tensor-grid-collabel"
                transform={`translate(${c * cellSize + cellSize / 2 + 3}, ${header - 4}) rotate(-55)`}
                fontSize={labelFont}
                fill={colTokens ? tokenColor(c) : undefined}
              >
                {name}
              </text>
            ))}
            {cells}
            {colDividers?.map((c) => (
              <line key={c} className="tensor-grid-divider" x1={c * cellSize - 0.5} x2={c * cellSize - 0.5} y1={header - 3} y2={header + rows * cellSize + 2} />
            ))}
            {[...(highlightRows ?? [])].map((r) => (
              <rect key={`hr${r}`} className="row-highlight" x={-1.5} y={header + r * cellSize - 1.5} width={cols * cellSize + 2} height={cellSize + 2} />
            ))}
            {[...(highlightCols ?? [])].map((c) => (
              <rect key={`hc${c}`} className="row-highlight" x={c * cellSize - 1.5} y={header - 1.5} width={cellSize + 2} height={rows * cellSize + 2} />
            ))}
          </svg>
          {hovered && (
            <div
              className="tensor-grid-tooltip"
              role="status"
              style={{ left: (hovered.col + 1) * cellSize + 4, top: header + hovered.row * cellSize - 4 }}
            >
              <div>
                {rowTokens?.[hovered.row] ?? rowLabels?.[hovered.row] ?? ''}
                {colNames ? ` → ${colNames[hovered.col]}` : ''} {shape.length === 1 ? `[${hovered.col}]` : `[${hovered.row}, ${hovered.col}]`} ={' '}
                {formatValue(hovered.value)}
              </div>
              {hoveredSources.length > 0 && (
                <div className="tooltip-sources">
                  from {hoveredSources.map((s) => `${s.indices.length} of ${shortName(s.id)}`).join(' and ')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </figure>
  )
}
