import { useState } from 'react'
import { transposed } from '../../components/display'
import { TensorGrid } from '../../components/TensorGrid'
import { dotProduct } from '../../engine'
import { Eq, Sym } from '../shared/Eq'
import { useSelectedToken } from '../shared/useSelectedToken'
import type { VizProps } from '../types'
import { DotProductPanel } from './DotProductPanel'
import { axisLabels, cellSizeFor } from './opInfo'

/**
 * A matrix multiply. The timeline fills the output row by row; clicking an
 * output cell breaks it down into its dot product.
 */
export function MatmulOp({ trace, scope }: VizProps) {
  const e = trace.get(scope)
  const a = trace.get(e.inputs[0])
  const b = trace.get(e.inputs[1])
  const [m, n] = e.shape
  const k = a.shape[1]
  const transposeB = Boolean(e.attrs.transposeB)
  const focus = useSelectedToken(trace)
  const [cell, setCell] = useState(() => ({ i: m === trace.tokens.length ? focus : 0, j: 0 }))
  const i = Math.min(cell.i, m - 1)
  const j = Math.min(cell.j, n - 1)

  const aLabels = axisLabels(trace, a)
  const outLabels = axisLabels(trace, e)
  // Show B as [k × n] so the picture is always "row of A meets column of B".
  const bData = transposeB ? transposed(b.data, b.shape[0], b.shape[1]) : b.data
  const bLabels = transposeB ? { colTokens: aLabels.rowTokens } : axisLabels(trace, b)
  const cs = cellSizeFor([m, n, k])

  const dot = dotProduct(trace, scope, i, j)
  const rowName = outLabels.rowTokens?.[i] ?? `row ${i}`
  const colName = outLabels.colTokens?.[j] ?? outLabels.colLabels?.[j] ?? `column ${j}`
  // If this matmul is the first half of a linear layer, the bias add is the next traced event.
  const biasAdd = scope.endsWith('.matmul') ? trace.events.get(scope.slice(0, -'.matmul'.length)) : undefined
  const bias = biasAdd?.op === 'add' ? { value: trace.get(biasAdd.inputs[1]).data[j], result: biasAdd.data[i * n + j] } : undefined

  return (
    <>
      <Eq step="inputs">
        <TensorGrid label="A" traceId={a.id} data={a.data} shape={a.shape} {...aLabels} highlightRows={new Set([i])} cellSize={cs} />
        <Sym>×</Sym>
        <TensorGrid
          label={transposeB ? 'Bᵀ' : 'B'}
          traceId={transposeB ? undefined : b.id}
          data={bData}
          shape={[k, n]}
          {...bLabels}
          highlightCols={new Set([j])}
          cellSize={cs}
        />
        <Sym>=</Sym>
        <div data-step="output">
          <TensorGrid
            label="Output (click a cell)"
            traceId={e.id}
            data={e.data}
            shape={e.shape}
            {...outLabels}
            highlight={new Set([i * n + j])}
            onCellClick={(c) => setCell({ i: c.row, j: c.col })}
            cellsClassName="mm-out"
            cellSize={cs}
          />
        </div>
      </Eq>
      <DotProductPanel dot={dot} rowName={rowName} colName={colName} output={e.data[i * n + j]} bias={bias} />
    </>
  )
}
