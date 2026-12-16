import { revealTimeline } from '../shared/reveal'
import type { VizModule } from '../types'
import { MlpView } from './MlpView'

export const mlpModule: VizModule = {
  id: 'mlp',
  title: 'Feed-forward network',
  lesson: 'mlp',
  children: ['op'],
  scopes: ['norm', 'up', 'up.weight', 'gelu', 'down', 'down.weight'],
  Component: MlpView,
  timeline: ({ root }) =>
    revealTimeline(root, [
      { step: 'net', label: 'network' },
      { step: 'gelu', label: 'GELU' },
      { step: 'all', label: 'as matrices' },
    ]),
}
