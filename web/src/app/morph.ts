import { flushSync } from 'react-dom'
import { prefersLessMotion } from '../components/usePrefersReducedMotion'

interface MorphOptions {
  /**
   * Only the words glide, and the rest of the page stays live. Browsers don't
   * deliver clicks to anything that takes part in a transition, so without this
   * a button pressed right after a change would do nothing.
   */
  wordsOnly?: boolean
  /** The element that grows into the next screen's stage. */
  into?: Element | null
  /** After the change, finds the element the old stage shrinks into. */
  outOf?(): Element | null
}

const STAGE = '.stage'
const BOX = 'zoom-box'

let latest: ViewTransition | undefined

/**
 * Changes the screen and lets the browser animate from the old picture to the
 * new one: elements that carry the same view-transition-name glide to their new
 * place. Browsers without view transitions, and people who prefer less motion,
 * just get the change.
 */
export function morph(change: () => void, { wordsOnly = false, into, outOf }: MorphOptions = {}) {
  if (prefersLessMotion() || !document.startViewTransition) {
    change()
    return
  }
  // Names that are only borrowed for this one move, and given back when it's over.
  const renamed: HTMLElement[] = []
  const rename = (el: Element | null | undefined, name: string) => {
    if (!(el instanceof HTMLElement)) return
    el.style.viewTransitionName = name
    renamed.push(el)
  }
  if (into) {
    rename(document.querySelector(STAGE), 'none')
    rename(into, BOX)
  } else if (outOf) {
    rename(document.querySelector(STAGE), BOX)
  }
  const root = document.documentElement
  root.toggleAttribute('data-words-only', wordsOnly)
  const transition = document.startViewTransition(() => {
    for (const el of renamed.splice(0)) el.style.viewTransitionName = ''
    flushSync(change)
    if (into) {
      rename(document.querySelector(STAGE), BOX)
    } else if (outOf) {
      const box = outOf()
      if (box) {
        rename(document.querySelector(STAGE), 'none')
        rename(box, BOX)
      }
    }
  })
  latest = transition
  // Moving on before the animation ends cuts it short. That's fine, and not an error.
  transition.ready.catch(() => undefined)
  transition.finished
    .catch(() => undefined)
    .then(() => {
      for (const el of renamed) el.style.viewTransitionName = ''
      // A newer one may already be running, with its own setting.
      if (latest === transition) root.removeAttribute('data-words-only')
    })
}
