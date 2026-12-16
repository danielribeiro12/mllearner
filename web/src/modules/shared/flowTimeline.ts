import { gsap } from 'gsap'

/**
 * Builds a "data flows through the diagram" timeline from markup:
 *
 * - `data-flow="<step>"` puts an element in a step; `data-order="<n>"` orders it within the step (default 0).
 * - `.flow-dots` groups (see FlowDots) are packets: their dots travel along the wire (slide = data moves).
 * - Anything else is revealed from dim to full; a `.flash-ring` inside it, or `data-flash` on an HTML
 *   element, flashes as the data arrives (flash = computed).
 *
 * Groups of the same order play together and orders play in sequence. A label follows each step.
 */
export interface FlowStep {
  step: string
  label: string
}

const DIM = 0.15
const FLASH = 'rgba(245, 166, 35, 0.6)'

export function flowTimeline(root: Element, steps: readonly FlowStep[]): gsap.core.Timeline {
  const q = gsap.utils.selector(root)
  const tl = gsap.timeline({ paused: true })
  const revealable = q('[data-flow]').filter((el) => !el.classList.contains('flow-dots'))
  if (revealable.length) tl.set(revealable, { opacity: DIM })
  tl.addLabel('start')

  // `cursor` is when the next group may start: as soon as the head of the previous packet train arrives,
  // so data streams through instead of waiting for every token to land.
  let cursor = tl.duration()
  for (const { step, label } of steps) {
    const els = q(`[data-flow="${step}"]`)
    const orders = [...new Set(els.map(order))].sort((a, b) => a - b)
    for (const o of orders) {
      const group = els.filter((el) => order(el) === o)
      const at = cursor
      let next = at + 0.15
      const reveal = group.filter((el) => !el.classList.contains('flow-dots'))
      if (reveal.length) tl.to(reveal, { opacity: 1, duration: 0.25 }, at)
      const flashed = flash(tl, reveal, at)
      if (flashed) next = Math.max(next, at + 0.25)
      for (const g of group.filter((el) => el.classList.contains('flow-dots'))) {
        next = Math.max(next, travel(tl, [...g.querySelectorAll('path')], at + (flashed ? 0.15 : 0)))
      }
      cursor = next
    }
    tl.addLabel(label, cursor)
  }
  // Let the last trains land before the timeline ends.
  tl.to({}, { duration: 0 }, Math.max(cursor, tl.duration()))
  return tl
}

const order = (el: Element) => Number((el as HTMLElement).dataset.order ?? 0)

function flash(tl: gsap.core.Timeline, els: Element[], at: number): boolean {
  const rings = els.flatMap((el) => (el.classList.contains('flash-ring') ? [el] : [...el.querySelectorAll('.flash-ring')]))
  const html = els.filter((el) => el instanceof HTMLElement && el.dataset.flash !== undefined)
  if (rings.length) {
    tl.fromTo(rings, { opacity: 0 }, { opacity: 1, duration: 0.16, yoyo: true, repeat: 1, immediateRender: false }, at)
  }
  if (html.length) {
    tl.fromTo(
      html,
      { boxShadow: '0 0 0 0px rgba(245, 166, 35, 0)' },
      { boxShadow: `0 0 0 6px ${FLASH}`, duration: 0.16, yoyo: true, repeat: 1, immediateRender: false },
      at,
    )
  }
  return rings.length + html.length > 0
}

/**
 * Packet positions, as stroke-dashoffset on a path with pathLength=1. A dot sits at distance −offset along the
 * wire, so an offset above 0 puts it before the start and one below −1 past the end: off the wire, not drawn.
 * Visibility needs no separate tween, so playing, reversing and scrubbing all agree.
 */
const BEFORE = 0.03
const AFTER = -1.03

/** Moves a train of dots from the start of their path to its end. Returns when the first dot arrives. */
function travel(tl: gsap.core.Timeline, dots: SVGPathElement[], at: number): number {
  if (!dots.length) return at
  const length = dots[0].getTotalLength?.() ?? 100
  const duration = gsap.utils.clamp(0.28, 0.7, length / 420)
  const each = Math.min(0.09, 0.6 / dots.length)
  // Animated as an SVG attribute: the CSS route rounds px values (even the start value), and these offsets are
  // fractions of the path.
  tl.fromTo(
    dots,
    { attr: { 'stroke-dashoffset': BEFORE } },
    { attr: { 'stroke-dashoffset': AFTER }, duration, ease: 'none', stagger: each, immediateRender: false },
    at,
  )
  return at + duration
}
