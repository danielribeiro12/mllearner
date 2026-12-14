/**
 * Display transforms: rearranging and ordering traced values for drawing.
 * None of these produce new model values.
 */

/** Row r of a row-major [rows, cols] array. */
export function rowOf(data: Float32Array, cols: number, r: number): Float32Array {
  return data.subarray(r * cols, (r + 1) * cols)
}

/** The same values laid out transposed, e.g. to draw Kᵀ next to Q. */
export function transposed(data: ArrayLike<number>, rows: number, cols: number): Float32Array {
  const out = new Float32Array(rows * cols)
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out[c * rows + r] = data[r * cols + c]
  return out
}

/** Indices of the k largest values, largest first. */
export function topK(values: ArrayLike<number>, k: number): number[] {
  return Array.from({ length: values.length }, (_, i) => i)
    .sort((a, b) => values[b] - values[a])
    .slice(0, k)
}

export function formatPct(p: number): string {
  return p >= 0.995 ? '100%' : p < 0.005 ? '<1%' : `${Math.round(p * 100)}%`
}
