/**
 * Pure tensor ops. Each takes and returns Tensors and never records anything;
 * forward.ts wraps every call in a trace event. Sums accumulate in float64 and
 * are stored as float32.
 */
import { dims2, tensor, type Tensor } from './tensor'

/** a @ b, or a @ bᵀ when transposeB is set. a: [m, k], b: [k, n] (or [n, k]). */
export function matmul(a: Tensor, b: Tensor, transposeB = false): Tensor {
  const [m, k] = dims2(a)
  const [br, bc] = dims2(b)
  const n = transposeB ? br : bc
  if ((transposeB ? bc : br) !== k) {
    throw new Error(`matmul shape mismatch: [${a.shape}] @ [${b.shape}]${transposeB ? 'ᵀ' : ''}`)
  }
  const out = new Float32Array(m * n)
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      let sum = 0
      for (let p = 0; p < k; p++) {
        sum += a.data[i * k + p] * (transposeB ? b.data[j * k + p] : b.data[p * n + j])
      }
      out[i * n + j] = sum
    }
  }
  return { shape: [m, n], data: out }
}

/** Element-wise a + b. b may also be a 1-D row added to every row of a (a bias). */
export function add(a: Tensor, b: Tensor): Tensor {
  const [rows, cols] = dims2(a)
  const sameShape = a.data.length === b.data.length
  if (!sameShape && !(b.shape.length === 1 && b.shape[0] === cols)) {
    throw new Error(`add shape mismatch: [${a.shape}] + [${b.shape}]`)
  }
  const out = new Float32Array(rows * cols)
  for (let i = 0; i < out.length; i++) out[i] = a.data[i] + b.data[sameShape ? i : i % cols]
  return { shape: [...a.shape], data: out }
}

export function scale(a: Tensor, factor: number): Tensor {
  return { shape: [...a.shape], data: a.data.map((v) => v * factor) }
}

/** Causal mask on a square [T, T] score matrix: entries above the diagonal become -Infinity. */
export function causalMask(a: Tensor): Tensor {
  const [rows, cols] = dims2(a)
  const out = Float32Array.from(a.data)
  for (let i = 0; i < rows; i++) for (let j = i + 1; j < cols; j++) out[i * cols + j] = -Infinity
  return { shape: [...a.shape], data: out }
}

/** Softmax over each row. -Infinity entries get probability 0. */
export function softmax(a: Tensor): Tensor {
  const [rows, cols] = dims2(a)
  const out = new Float32Array(rows * cols)
  for (let i = 0; i < rows; i++) {
    const row = a.data.subarray(i * cols, (i + 1) * cols)
    let max = -Infinity
    for (const v of row) max = Math.max(max, v)
    let sum = 0
    const exps = Array.from(row, (v) => {
      const e = Math.exp(v - max)
      sum += e
      return e
    })
    for (let j = 0; j < cols; j++) out[i * cols + j] = exps[j] / sum
  }
  return { shape: [...a.shape], data: out }
}

/** LayerNorm over each row with biased variance, like torch.nn.LayerNorm. */
export function layerNorm(x: Tensor, weight: Tensor, bias: Tensor, eps: number): Tensor {
  const [rows, cols] = dims2(x)
  const out = new Float32Array(rows * cols)
  for (let i = 0; i < rows; i++) {
    const row = x.data.subarray(i * cols, (i + 1) * cols)
    let mean = 0
    for (const v of row) mean += v
    mean /= cols
    let variance = 0
    for (const v of row) variance += (v - mean) ** 2
    variance /= cols
    const inv = 1 / Math.sqrt(variance + eps)
    for (let j = 0; j < cols; j++) {
      out[i * cols + j] = (row[j] - mean) * inv * weight.data[j] + bias.data[j]
    }
  }
  return { shape: [...x.shape], data: out }
}

/** GELU, tanh approximation (GPT-2 style; torch gelu(approximate='tanh')). */
export function gelu(x: Tensor): Tensor {
  const c = Math.sqrt(2 / Math.PI)
  return { shape: [...x.shape], data: x.data.map((v) => 0.5 * v * (1 + Math.tanh(c * (v + 0.044715 * v ** 3)))) }
}

/** Rows of a lookup table: [vocab, d] indexed by ids gives [ids.length, d]. */
export function embedding(table: Tensor, ids: readonly number[]): Tensor {
  const [rows, d] = dims2(table)
  const out = new Float32Array(ids.length * d)
  ids.forEach((id, i) => {
    if (id < 0 || id >= rows) throw new Error(`embedding id ${id} out of range [0, ${rows})`)
    out.set(table.data.subarray(id * d, (id + 1) * d), i * d)
  })
  return { shape: [ids.length, d], data: out }
}

/** Columns [start, end) of a 2-D tensor: how one head's slice is taken from Q, K or V. */
export function sliceCols(x: Tensor, start: number, end: number): Tensor {
  const [rows, cols] = dims2(x)
  const width = end - start
  const out = new Float32Array(rows * width)
  for (let i = 0; i < rows; i++) out.set(x.data.subarray(i * cols + start, i * cols + end), i * width)
  return { shape: [rows, width], data: out }
}

/** Side-by-side concatenation of 2-D tensors with equal row counts: merging heads. */
export function concatCols(parts: readonly Tensor[]): Tensor {
  const rows = dims2(parts[0])[0]
  const widths = parts.map((p) => dims2(p)[1])
  const total = widths.reduce((a, b) => a + b, 0)
  const out = tensor([rows, total])
  let offset = 0
  parts.forEach((p, n) => {
    if (dims2(p)[0] !== rows) throw new Error('concatCols: row counts differ')
    for (let i = 0; i < rows; i++) {
      out.data.set(p.data.subarray(i * widths[n], (i + 1) * widths[n]), i * total + offset)
    }
    offset += widths[n]
  })
  return out
}

/** The length (L2 norm) of each row: [rows, 1]. How big a token's vector, or an edit to it, is. */
export function rowNorm(x: Tensor): Tensor {
  const [rows, cols] = dims2(x)
  const out = tensor([rows, 1])
  for (let i = 0; i < rows; i++) {
    let s = 0
    for (let j = 0; j < cols; j++) s += x.data[i * cols + j] ** 2
    out.data[i] = Math.sqrt(s)
  }
  return out
}

/** Zeros shaped like x: a knocked-out part contributes nothing. */
export function zerosLike(x: Tensor): Tensor {
  return tensor(x.shape)
}
