import { revealTimeline } from '../shared/reveal'
import type { VizModule } from '../types'
import { OutputView } from './OutputView'

export const outputModule: VizModule = {
  id: 'output',
  title: 'Output layer',
  lesson: 'output',
  children: ['op'],
  scopes: ['final.norm', 'unembed', 'unembed.weight', 'probs'],
  Component: OutputView,
  timeline: ({ root }) =>
    revealTimeline(root, [
      { step: 'logits', label: 'logits' },
      { step: 'probs', label: 'probabilities' },
      { step: 'next', label: 'prediction' },
    ]),
}
