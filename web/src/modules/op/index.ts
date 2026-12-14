import { gsap } from 'gsap'
import { revealTimeline } from '../shared/reveal'
import type { VizModule } from '../types'
import { OpView } from './OpView'

/** Fill the matmul output one row at a time: one step per row. */
function matmulTimeline(root: HTMLElement, rows: number, cols: number, rowNames: readonly string[]) {
  const q = gsap.utils.selector(root)
  const cells = q('.mm-out rect.cell')
  const tl = gsap.timeline({ paused: true })
  tl.set(cells, { opacity: 0.08 })
  tl.addLabel('start')
  for (let r = 0; r < rows; r++) {
    tl.to(cells.slice(r * cols, (r + 1) * cols), { opacity: 1, duration: 0.3, stagger: Math.min(0.03, 0.6 / cols) })
    tl.addLabel(`row ${r}${rowNames[r] ? `: ${rowNames[r]}` : ''}`)
  }
  return tl
}

export const opModule: VizModule = {
  id: 'op',
  title: 'Operation',
  children: [],
  scopes: [''],
  Component: OpView,
  timeline({ trace, scope, root }) {
    const e = trace.get(scope)
    if (e.op === 'matmul') {
      const rowNames = e.shape[0] === trace.tokens.length ? trace.tokens : []
      return matmulTimeline(root, e.shape[0], e.shape[1], rowNames)
    }
    return revealTimeline(root, [
      { step: 'inputs', label: 'inputs' },
      { step: 'output', label: 'output' },
    ])
  },
}
