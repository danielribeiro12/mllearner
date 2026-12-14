/** A dense row-major float32 tensor. The engine only uses 1-D and 2-D tensors. */
export interface Tensor {
  readonly shape: readonly number[]
  readonly data: Float32Array
}

export function sizeOf(shape: readonly number[]): number {
  return shape.reduce((a, b) => a * b, 1)
}

export function tensor(shape: readonly number[], data?: ArrayLike<number>): Tensor {
  const size = sizeOf(shape)
  if (data && data.length !== size) {
    throw new Error(`data length ${data.length} does not match shape [${shape.join(', ')}]`)
  }
  return { shape: [...shape], data: data ? Float32Array.from(data) : new Float32Array(size) }
}

/** Rows and columns of a 2-D tensor (a 1-D tensor is one row). */
export function dims2(t: Tensor): [rows: number, cols: number] {
  if (t.shape.length === 1) return [1, t.shape[0]]
  if (t.shape.length === 2) return [t.shape[0], t.shape[1]]
  throw new Error(`expected a 1-D or 2-D tensor, got shape [${t.shape.join(', ')}]`)
}
