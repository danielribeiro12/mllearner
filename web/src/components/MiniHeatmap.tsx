import { useMemo } from 'react'
import { divergingColor, maxAbsFinite } from './colors'

interface HeatmapCellsProps {
  data: ArrayLike<number>
  shape: readonly number[]
  cell?: number
  x?: number
  y?: number
}

/** Gapless thumbnail cells, for placing inside a larger SVG diagram. */
export function HeatmapCells({ data, shape, cell = 3, x = 0, y = 0 }: HeatmapCellsProps) {
  const [rows, cols] = shape.length === 1 ? [1, shape[0]] : [shape[0], shape[1]]
  const color = useMemo(() => divergingColor(maxAbsFinite(data)), [data])
  const rects = []
  for (let i = 0; i < rows * cols; i++) {
    rects.push(<rect key={i} x={(i % cols) * cell} y={Math.floor(i / cols) * cell} width={cell} height={cell} fill={color(data[i])} />)
  }
  return (
    <g transform={`translate(${x}, ${y})`} pointerEvents="none">
      {rects}
      <rect width={cols * cell} height={rows * cell} fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth={0.5} />
    </g>
  )
}
