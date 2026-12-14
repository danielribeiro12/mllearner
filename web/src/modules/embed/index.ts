import { gsap } from 'gsap'
import type { VizModule } from '../types'
import { EmbedView } from './EmbedView'

/**
 * Steps: look up each token's row → look up each position's row → add them.
 * Slides mean data moving in; the flash on the output means it was computed.
 */
export const embedModule: VizModule = {
  id: 'embed',
  title: 'Embeddings',
  children: [],
  scopes: ['tok', 'pos', 'out'],
  Component: EmbedView,
  timeline({ root }) {
    const q = gsap.utils.selector(root)
    const tl = gsap.timeline({ paused: true })
    tl.addLabel('start')
    tl.fromTo(q('[data-step="tok"]'), { autoAlpha: 0, x: -24 }, { autoAlpha: 1, x: 0, duration: 0.6 })
    tl.addLabel('token embedding')
    tl.fromTo(q('[data-step="pos"]'), { autoAlpha: 0, x: -24 }, { autoAlpha: 1, x: 0, duration: 0.6 })
    tl.addLabel('position embedding')
    tl.fromTo(q('[data-step="out"]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 })
    tl.fromTo(
      q('[data-step="out"] rect.cell'),
      { opacity: 0.15 },
      { opacity: 1, duration: 0.25, stagger: { each: 0.004, from: 'start' } },
    )
    tl.addLabel('sum')
    return tl
  },
}
