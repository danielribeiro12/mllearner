import { revealTimeline } from '../shared/reveal'
import type { VizModule } from '../types'
import { AttentionView } from './AttentionView'

export const attentionModule: VizModule = {
  id: 'attention',
  title: 'Multi-head attention',
  children: ['op'],
  scopes: ['norm', '{q,k,v}', '{q,k,v}.weight', 'head.*.*', 'concat', 'proj', 'proj.weight'],
  lesson: 'attention',
  lessonAfter: true,
  Component: AttentionView,
  timeline: ({ root }) =>
    revealTimeline(root, [
      { step: 'who', label: 'who looks at whom' },
      { step: 'qkv', label: 'queries, keys, values' },
      { step: 'head', label: 'one head' },
      { step: 'merge', label: 'combine heads' },
    ]),
}
