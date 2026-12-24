import { rowOf } from '../components/display'
import { encode, forward, type ModelWeights, type Trace } from '../engine'

/** The journey tells its story on fixed sentences, so its words can be checked against the model (journey.test.ts). */
export const STORY = 'the mouse ate the'
export const OTHER = 'the cat ate the'

/** Positions in the story, where 0 is the start marker. */
export const FIRST_THE = 1
export const MOUSE = 2
export const ATE = 3
export const LAST_THE = 4

/** The model's work on the journey's sentences: everything the scenes read their numbers from. */
export interface Run {
  weights: ModelWeights
  story: Trace
  other: Trace
}

export function makeRun(weights: ModelWeights): Run {
  const on = (text: string) => forward(weights, encode(text, weights.vocab))
  return { weights, story: on(STORY), other: on(OTHER) }
}

/** One word's row of a traced tensor. */
export function rowAt(trace: Trace, id: string, position: number): Float32Array {
  const e = trace.get(id)
  return rowOf(e.data, e.shape[1], position)
}
