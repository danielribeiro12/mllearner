import { createContext, useContext } from 'react'
import type { ModelWeights, Tokenized, Trace } from '../engine'
import { useViewStore } from '../store/viewStore'

/** The model and its run on the learner's sentence: everything a page reads its numbers from. */
export interface Experiment {
  weights: ModelWeights
  /** The run with the learner's switches applied. */
  trace: Trace
  /** The same sentence with nothing switched off (the same object when nothing is). */
  baseline: Trace
  tokenized: Tokenized
  text: string
  examples: readonly string[]
}

export const ExperimentContext = createContext<Experiment | null>(null)

export function useExperiment(): Experiment & { selected: number } {
  const e = useContext(ExperimentContext)
  if (!e) throw new Error('useExperiment needs an ExperimentContext')
  const picked = useViewStore((s) => s.selectedToken)
  const last = e.trace.tokens.length - 1
  /** The word in focus: the learner's pick, or the last word. */
  return { ...e, selected: picked !== null && picked <= last ? picked : last }
}
