import { flowTimeline } from '../shared/flowTimeline'
import type { VizModule } from '../types'
import { BlockView } from './BlockView'

export const blockModule: VizModule = {
  id: 'block',
  title: 'Transformer block',
  lesson: 'block',
  children: ['attention', 'mlp', 'layernorm', 'op'],
  scopes: ['attn.norm', 'attn.proj', 'attn.residual', 'mlp.norm', 'mlp.down', 'mlp.residual'],
  Component: BlockView,
  timeline: ({ root }) =>
    flowTimeline(root, [
      { step: 'attn', label: 'attention sublayer' },
      { step: 'mlp', label: 'feed-forward sublayer' },
    ]),
}
