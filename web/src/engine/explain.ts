/**
 * Breakdowns of single output cells, for the zoomed-in views. These compute
 * the intermediate terms an op sums over, so views can show them without doing
 * any math themselves.
 */
import type { Trace, TensorId } from './trace'

export interface DotTerm {
  k: number
  a: number
  b: number
  product: number
  /** Everything added up so far, this product included. */
  total: number
}

export interface DotProduct {
  /** Flat indices of the cells used in input A and input B, in term order. */
  aIndices: number[]
  bIndices: number[]
  terms: DotTerm[]
  sum: number
}

/** Cell (i, j) of a matmul event as a dot product: Σₖ A[i, k] · B[k, j] (B[j, k] when transposed). */
export function dotProduct(trace: Trace, id: TensorId, i: number, j: number): DotProduct {
  const e = trace.get(id)
  if (e.op !== 'matmul') throw new Error(`${id} is a ${e.op}, not a matmul`)
  const a = trace.get(e.inputs[0])
  const b = trace.get(e.inputs[1])
  const k = a.shape[1]
  const bCols = b.shape[1]
  const transposeB = Boolean(e.attrs.transposeB)
  const aIndices: number[] = []
  const bIndices: number[] = []
  const terms: DotTerm[] = []
  let sum = 0
  for (let p = 0; p < k; p++) {
    const ai = i * k + p
    const bi = transposeB ? j * bCols + p : p * bCols + j
    const product = a.data[ai] * b.data[bi]
    aIndices.push(ai)
    bIndices.push(bi)
    sum += product
    terms.push({ k: p, a: a.data[ai], b: b.data[bi], product, total: sum })
  }
  return { aIndices, bIndices, terms, sum }
}

export interface BlendPart {
  /** The word read, by position. */
  position: number
  /** Its share of the reader's attention. */
  share: number
  /** Its value, and that value times the share. */
  value: Float32Array
  part: Float32Array
}

/** What one word picks up in one head: the values it reads, each scaled by its share. The parts add up to the head's output. */
export function blend(trace: Trace, head: TensorId, reader: number): BlendPart[] {
  const weights = trace.get(`${head}.weights`)
  const values = trace.get(`${head}.v`)
  const [T, d] = values.shape
  return Array.from({ length: T }, (_, position) => {
    const share = weights.data[reader * T + position]
    const value = values.data.slice(position * d, (position + 1) * d)
    return { position, share, value, part: value.map((v) => v * share) }
  })
}
