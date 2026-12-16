import { revealTimeline } from '../shared/reveal'
import type { VizModule } from '../types'
import { LayerNormView } from './LayerNormView'

export const layerNormModule: VizModule = {
  id: 'layernorm',
  title: 'LayerNorm',
  lesson: 'layernorm',
  children: [],
  scopes: ['', 'weight', 'bias'],
  Component: LayerNormView,
  timeline: ({ root }) =>
    revealTimeline(root, [
      { step: 'rows', label: 'all rows' },
      { step: 'one', label: 'one token' },
    ]),
}
