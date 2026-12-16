import { revealTimeline } from '../shared/reveal'
import type { VizModule } from '../types'
import { EmbedView } from './EmbedView'

export const embedModule: VizModule = {
  id: 'embed',
  title: 'Embeddings',
  lesson: 'embed',
  children: ['op'],
  scopes: ['tok', 'pos', 'out', 'tok.weight', 'pos.weight'],
  Component: EmbedView,
  timeline: ({ root }) =>
    revealTimeline(root, [
      { step: 'tok', label: 'token lookup' },
      { step: 'pos', label: 'position lookup' },
      { step: 'out', label: 'sum' },
    ]),
}
