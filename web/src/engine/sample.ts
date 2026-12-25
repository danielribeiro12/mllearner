/**
 * Picking the next token from the last row of logits: temperature, top-k, then
 * a draw u ∈ [0, 1) against the cumulative probabilities. The views show every
 * number here, so they live in the engine, not in the components.
 */
import { forward } from './forward'
import { encode } from './tokenizer'
import type { Trace } from './trace'
import type { ModelWeights } from './weights'

export interface SampleSettings {
  /** 0 means greedy: always the most likely token. */
  temperature: number
  /** Keep only the k most likely tokens; 0 keeps all of them. */
  topK: number
}

export interface Sample {
  /** The final distribution after temperature and top-k (sums to 1 over kept tokens). */
  probs: Float32Array
  /** Token ids sorted from most to least likely, with their probabilities. */
  ranked: { id: number; prob: number; kept: boolean }[]
  /** The random draw (ignored when greedy). */
  u: number
  /** The picked token id: the first in `ranked` whose running total of probs passes u. */
  chosen: number
}

/** Samples the token after the last position of `trace`. */
export function sampleNext(trace: Trace, settings: SampleSettings, u: number): Sample {
  const logits = trace.get('unembed')
  const v = logits.shape[1]
  const last = logits.data.subarray(logits.data.length - v)
  const order = Array.from({ length: v }, (_, i) => i).sort((a, b) => last[b] - last[a] || a - b)
  const keep = settings.temperature <= 0 ? 1 : settings.topK > 0 ? Math.min(settings.topK, v) : v

  const probs = new Float32Array(v)
  if (keep === 1) {
    probs[order[0]] = 1
  } else {
    const t = settings.temperature
    const max = last[order[0]]
    let sum = 0
    for (const id of order.slice(0, keep)) sum += Math.exp((last[id] - max) / t)
    for (const id of order.slice(0, keep)) probs[id] = Math.exp((last[id] - max) / t) / sum
  }

  let chosen = order[0]
  if (keep > 1) {
    let cumulative = 0
    for (const id of order.slice(0, keep)) {
      cumulative += probs[id]
      chosen = id
      if (u < cumulative) break
    }
  }
  return { probs, ranked: order.map((id, r) => ({ id, prob: probs[id], kept: r < keep })), u, chosen }
}

/** A small seeded random generator (mulberry32), so a generation can be replayed exactly. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Lets the model finish a text by itself, up to its first full stop or `maxWords` words. The same seed writes the same sentence. */
export function writeSentence(weights: ModelWeights, start: string, maxWords: number, seed: number): string {
  const random = seededRandom(seed)
  const words = [start]
  while (words.length < maxWords && words.at(-1) !== '.') {
    const trace = forward(weights, encode(words.join(' '), weights.vocab))
    words.push(weights.vocab[sampleNext(trace, { temperature: 1, topK: 0 }, random()).chosen])
  }
  return words.join(' ')
}
