import { gsap } from 'gsap'

export interface RevealStep {
  /** Matches elements with data-step="<step>" inside the root. */
  step: string
  label: string
}

const PULSE = '#e08a00'

/**
 * A timeline that brings each step's section in, then moves the data through
 * its equations left to right: each term slides in from the left (data moves)
 * and each operator pulses as the data passes through it (computed). One label
 * per step.
 */
export function revealTimeline(root: HTMLElement, steps: readonly RevealStep[]): gsap.core.Timeline {
  const q = gsap.utils.selector(root)
  const tl = gsap.timeline({ paused: true })
  tl.addLabel('start')
  for (const { step, label } of steps) {
    const targets = q(`[data-step="${step}"]`)
    if (!targets.length) {
      tl.addLabel(label)
      continue
    }
    const at = tl.duration()
    tl.fromTo(targets, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.08 }, at)
    let cursor = at + 0.25
    for (const eq of targets.flatMap((t) => (t.classList.contains('eq') ? [t] : [...t.querySelectorAll('.eq')]))) {
      for (const term of eq.children) {
        cursor = term.classList.contains('sym') ? pulse(tl, term, cursor) : slideIn(tl, term, cursor)
      }
    }
    tl.addLabel(label, Math.max(cursor, tl.duration()))
  }
  return tl
}

function slideIn(tl: gsap.core.Timeline, term: Element, at: number): number {
  tl.fromTo(term, { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: 0.3, ease: 'power2.out' }, at)
  return at + 0.16
}

function pulse(tl: gsap.core.Timeline, op: Element, at: number): number {
  const glyph = op.querySelector('.sym-glyph') ?? op
  const color = getComputedStyle(glyph).color
  tl.fromTo(
    glyph,
    { scale: 1, color },
    { scale: 1.45, color: PULSE, duration: 0.14, yoyo: true, repeat: 1, ease: 'power1.inOut', immediateRender: false },
    at,
  )
  return at + 0.2
}
