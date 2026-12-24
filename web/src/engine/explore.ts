/**
 * Questions a learner can ask about the trained model: which words does it
 * treat alike, and what does one neuron react to? Every answer comes from the
 * real weights or real forward passes.
 */
import { forward } from './forward'
import { BOS, UNK } from './tokenizer'
import type { ModelWeights } from './weights'

export interface Likeness {
  id: number
  /** Cosine similarity of the two words' numbers: 1 means the same pattern, 0 nothing in common. */
  score: number
}

const isWord = (token: string) => token !== BOS && token !== UNK

/** The words whose learned numbers are most like those of word `id`, closest first. */
export function nearestWords(weights: ModelWeights, id: number, count: number): Likeness[] {
  const { data, shape } = weights.params.get('embed.tok.weight')!
  const d = shape[1]
  const row = (i: number) => data.subarray(i * d, (i + 1) * d)
  const dot = (a: Float32Array, b: Float32Array) => a.reduce((s, x, i) => s + x * b[i], 0)
  const me = row(id)
  return weights.vocab
    .map((word, i) => ({ word, id: i, score: dot(me, row(i)) / Math.sqrt(dot(me, me) * dot(row(i), row(i))) }))
    .filter((w) => w.id !== id && isWord(w.word))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(({ id: i, score }) => ({ id: i, score }))
}

/**
 * How strongly every neuron of a block fires at `position` when the word there
 * is swapped for each word the model knows. One forward pass per word; returns
 * word id → that block's neuron outputs.
 */
export function neuronResponses(weights: ModelWeights, ids: readonly number[], position: number, block: number, knockouts: readonly string[] = []): Map<number, Float32Array> {
  const out = new Map<number, Float32Array>()
  weights.vocab.forEach((word, id) => {
    if (!isWord(word)) return
    const { data, shape } = forward(weights, ids.map((x, i) => (i === position ? id : x)), { knockouts }).get(`block.${block}.mlp.gelu`)
    out.set(id, data.slice(position * shape[1], (position + 1) * shape[1]))
  })
  return out
}
