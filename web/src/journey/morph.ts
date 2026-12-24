import { flushSync } from 'react-dom'

/**
 * Changes the screen and lets the browser animate from the old picture to the
 * new one: elements that carry the same view-transition-name glide to their new
 * place. Browsers without view transitions, and people who prefer less motion,
 * just get the change.
 */
export function morph(change: () => void) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (still || !document.startViewTransition) {
    change()
    return
  }
  const transition = document.startViewTransition(() => flushSync(change))
  // Moving on before the animation ends cuts it short. That's fine, and not an error.
  for (const phase of [transition.ready, transition.finished]) phase.catch(() => undefined)
}
