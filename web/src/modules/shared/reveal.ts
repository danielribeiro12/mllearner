import { gsap } from 'gsap'

export interface RevealStep {
  /** Matches elements with data-step="<step>" inside the root. */
  step: string
  label: string
}

/** A timeline that slides each step's elements in, in order, with one label per step. */
export function revealTimeline(root: HTMLElement, steps: readonly RevealStep[]): gsap.core.Timeline {
  const q = gsap.utils.selector(root)
  const tl = gsap.timeline({ paused: true })
  tl.addLabel('start')
  for (const { step, label } of steps) {
    const targets = q(`[data-step="${step}"]`)
    if (targets.length) tl.fromTo(targets, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.08 })
    tl.addLabel(label)
  }
  return tl
}
