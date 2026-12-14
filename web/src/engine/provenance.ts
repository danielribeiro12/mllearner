/**
 * Cell-level provenance: which input cells an output cell was computed from.
 * Index math only; no values are computed here.
 */
import type { Trace, TensorId, TraceEvent } from './trace'

export interface Source {
  id: TensorId
  /** Flat row-major indices into that input. */
  indices: number[]
}

const cols = (e: { shape: number[] }) => e.shape[e.shape.length - 1]
const rowIndices = (row: number, width: number) => Array.from({ length: width }, (_, c) => row * width + c)

/** The input cells that produced cell `index` of event `id`. Parameters and unknown ids have none. */
export function provenance(trace: Trace, id: TensorId, index: number): Source[] {
  const e = trace.events.get(id)
  if (!e || e.op === 'param') return []
  const n = cols(e)
  const row = Math.floor(index / n)
  const col = index % n
  const input = (k: number): TraceEvent => trace.get(e.inputs[k])

  switch (e.op) {
    case 'embedding': {
      const ids = e.attrs.ids as readonly number[]
      return [{ id: e.inputs[0], indices: [ids[row] * n + col] }]
    }
    case 'add':
      return e.inputs.map((inp) => {
        const t = trace.get(inp)
        return { id: inp, indices: [t.data.length === e.data.length ? index : col] }
      })
    case 'matmul': {
      const a = input(0)
      const b = input(1)
      const k = cols(a)
      const bCols = cols(b)
      return [
        { id: a.id, indices: rowIndices(row, k) },
        {
          id: b.id,
          // a @ bᵀ reads row `col` of b; a @ b reads column `col` of b.
          indices: e.attrs.transposeB ? rowIndices(col, bCols) : Array.from({ length: k }, (_, p) => p * bCols + col),
        },
      ]
    }
    case 'scale':
    case 'mask':
    case 'gelu':
    case 'ablate':
      return [{ id: e.inputs[0], indices: [index] }]
    case 'softmax':
    case 'rownorm':
      return [{ id: e.inputs[0], indices: rowIndices(row, cols(input(0))) }]
    case 'layernorm':
      return [
        { id: e.inputs[0], indices: rowIndices(row, n) },
        { id: e.inputs[1], indices: [col] },
        { id: e.inputs[2], indices: [col] },
      ]
    case 'split': {
      const start = (e.attrs.head as number) * (e.attrs.size as number)
      return [{ id: e.inputs[0], indices: [row * cols(input(0)) + start + col] }]
    }
    case 'concat': {
      let offset = 0
      for (const inp of e.inputs) {
        const w = cols(trace.get(inp))
        if (col < offset + w) return [{ id: inp, indices: [row * w + (col - offset)] }]
        offset += w
      }
      return []
    }
    default:
      return []
  }
}

/**
 * Provenance for display: a linear layer's output (matmul then + bias) also
 * reports the matmul's own sources, because views draw `x × W = y` without the
 * intermediate product.
 */
export function displayProvenance(trace: Trace, id: TensorId, index: number): Source[] {
  const direct = provenance(trace, id, index)
  const e = trace.events.get(id)
  if (e?.op !== 'add') return direct
  const [first, second] = e.inputs.map((i) => trace.get(i))
  if (first.op !== 'matmul' || second.op !== 'param') return direct
  return [...direct, ...provenance(trace, first.id, index)]
}
