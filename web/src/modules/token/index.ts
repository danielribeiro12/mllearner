import { revealTimeline } from '../shared/reveal'
import type { VizModule } from '../types'
import { TokenView } from './TokenView'

export const tokenModule: VizModule = {
  id: 'token',
  title: 'Follow a token',
  children: ['embed', 'attention', 'mlp'],
  scopes: ['embed.out', 'block.*.*.residual', 'block.*.*.edit_size', '*.stream_size', 'lens.*.probs'],
  lesson: 'token',
  Component: TokenView,
  timeline: ({ root }) =>
    revealTimeline(root, [
      { step: 'ladder', label: 'up the stream' },
      { step: 'chart', label: 'when it settles' },
    ]),
}
