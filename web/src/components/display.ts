/**
 * Display transforms: rearranging and ordering traced values for drawing.
 * None of these produce new model values.
 */
import { BOS, UNK } from '../engine'

/** A token as people read it: the model's two special tokens get plain names. */
export function wordLabel(token: string): string {
  return token === BOS ? 'start' : token === UNK ? 'unknown' : token
}

/** Row r of a row-major [rows, cols] array. */
export function rowOf(data: Float32Array, cols: number, r: number): Float32Array {
  return data.subarray(r * cols, (r + 1) * cols)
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
