import { useState } from 'react'
import { NumberGrid } from '../components/NumberGrid'
import { transposed } from '../components/display'
import { dotProduct, type Trace } from '../engine'
import { Products } from './Products'

interface MatMulProps {
  trace: Trace
  /** A traced matmul event. */
  id: string
  /** Names of the three grids. */
  labels: readonly [string, string, string]
  /** Names for the rows of A (and of the result) and the columns of B (and of the result). */
  rowNames?: readonly string[]
  colNames?: readonly string[]
  tokens?: 'rows' | 'both'
  /** Cell sizes in px for A, B and the result. */
  cells: readonly [number, number, number]
  /** The result cell shown first. */
  start: { row: number; col: number }
  /** What the picked row and column are, in words, for the breakdown. */
  describe(row: number, col: number): { a: string; b: string }
}

/** A real matrix multiplication. Click any result to see the row, the column and the sum behind it. */
export function MatMul({ trace, id, labels, rowNames, colNames, tokens, cells, start, describe }: MatMulProps) {
  const [pick, setPick] = useState(start)
  const e = trace.get(id)
  const a = trace.get(e.inputs[0])
  const b = trace.get(e.inputs[1])
  const flipped = Boolean(e.attrs.transposeB)
  const [bRows, bCols] = flipped ? [b.shape[1], b.shape[0]] : b.shape
  const bData = flipped ? transposed(b.data, b.shape[0], b.shape[1]) : b.data
  const { row, col } = { row: Math.min(pick.row, e.shape[0] - 1), col: Math.min(pick.col, e.shape[1] - 1) }
  return (
    <>
      <div className="matmul">
        <NumberGrid label={labels[0]} data={a.data} rows={a.shape[0]} cols={a.shape[1]} rowNames={rowNames} tokens={tokens && 'rows'} cell={cells[0]} litRow={row} />
        <span className="mm-op">×</span>
        <NumberGrid label={labels[1]} data={bData} rows={bRows} cols={bCols} colNames={colNames} tokens={tokens === 'both' ? 'cols' : undefined} cell={cells[1]} litCol={col} />
        <span className="mm-op">=</span>
        <NumberGrid label={labels[2]} data={e.data} rows={e.shape[0]} cols={e.shape[1]} rowNames={rowNames} colNames={colNames} tokens={tokens} cell={cells[2]} picked={{ row, col }} onPick={(r, c) => setPick({ row: r, col: c })} wave />
      </div>
      <p className="panel-note">Click any square in the last grid. The outlined row and column are the numbers it was made from.</p>
      <Products key={`${row}:${col}`} dot={dotProduct(trace, id, row, col)} {...describe(row, col)} />
    </>
  )
}
