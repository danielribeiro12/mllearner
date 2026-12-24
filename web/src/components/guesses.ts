import type { Trace } from '../engine'
import { rowOf, topK } from './display'

export interface Guess {
  word: string
  p: number
}

/** The likeliest words in one row of probabilities. */
export function topOf(row: Float32Array, vocab: readonly string[], k = 5): Guess[] {
  return topK(row, k).map((i) => ({ word: vocab[i], p: row[i] }))
}

/** The model's next-word probabilities after `position` (the last word by default). */
export function probsAt(trace: Trace, position = trace.tokens.length - 1): Float32Array {
  return rowOf(trace.get('probs').data, trace.vocab.length, position)
}

/** The model's top guesses for the next word, likeliest first. */
export const topGuesses = (trace: Trace, k = 5): Guess[] => topOf(probsAt(trace), trace.vocab, k)

/** How likely the model thinks `word` comes next. */
export const chanceOf = (trace: Trace, word: string): number => probsAt(trace)[trace.vocab.indexOf(word)]
