import { revealTimeline } from '../shared/reveal'
import type { VizModule } from '../types'
import { GenerateView } from './GenerateView'

export const generateModule: VizModule = {
  id: 'generate',
  title: 'Generate',
  children: ['model'],
  scopes: ['unembed', 'probs'],
  lesson: 'generate',
  replayOnChange: false,
  Component: GenerateView,
  timeline: ({ root }) =>
    revealTimeline(root, [
      { step: 'loop', label: 'the loop' },
      { step: 'probs', label: 'probabilities' },
      { step: 'draw', label: 'the draw' },
    ]),
}
