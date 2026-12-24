/** The opening puzzle: one sentence, four parts to switch off, and exactly one that changes the model's mind. */
import { rowOf, topK } from '../components/display'
import type { Trace } from '../engine'

export const CHALLENGE_TEXT = 'the mouse ate the'

export interface ChallengePart {
  unit: string
  title: string
  does: string
}

export const CHALLENGE_PARTS: ChallengePart[] = [
  { unit: 'block.0.attn', title: 'Block 1 attention', does: 'Lets each word look back at the words before it.' },
  { unit: 'block.0.mlp', title: 'Block 1 feed-forward', does: 'Works on each word by itself.' },
  { unit: 'block.1.attn', title: 'Block 2 attention', does: 'Looks back again, using what block 1 worked out.' },
  { unit: 'block.1.mlp', title: 'Block 2 feed-forward', does: 'Works on each word once more before the guess.' },
]

export interface Guess {
  word: string
  p: number
}

/** The model's top guesses for the next word, likeliest first. */
export function topGuesses(trace: Trace, k = 5): Guess[] {
  const row = lastProbs(trace)
  return topK(row, k).map((i) => ({ word: trace.vocab[i], p: row[i] }))
}

/** How likely the model thinks `word` comes next. */
export function chanceOf(trace: Trace, word: string): number {
  return lastProbs(trace)[trace.vocab.indexOf(word)]
}

const lastProbs = (t: Trace) => rowOf(t.get('probs').data, t.vocab.length, t.tokens.length - 1)
