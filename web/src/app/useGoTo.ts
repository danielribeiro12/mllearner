import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import { depthOf, resolve } from '../pages/routes'
import { withDetail, writeExperiment } from '../store/shareUrl'
import { useViewStore } from '../store/viewStore'
import { morph } from './morph'

/**
 * Goes to another screen, with the words gliding along. Given a box that was
 * clicked, the box grows into the new page; on the way back to the map, the page
 * shrinks into its box again. Open pages keep the sentence and switches in the
 * URL (see store/shareUrl.ts).
 */
export function useGoTo() {
  const navigate = useNavigate()
  return useCallback(
    (to: string, box?: Element | null) => {
      const from = window.location.pathname.slice(import.meta.env.BASE_URL.length - 1)
      document.documentElement.dataset.travel = depthOf(to) >= depthOf(from) ? 'in' : 'out'
      const { text, knockouts } = useViewStore.getState()
      const search = resolve(to, Infinity) ? writeExperiment(withDetail(window.location.search, null), { text, knockouts }) : ''
      const toMap = resolve(to, Infinity)?.page.id === 'overview' && resolve(from, Infinity) !== null
      morph(
        () => {
          void navigate({ pathname: to, search })
          window.scrollTo({ top: 0, behavior: 'instant' })
        },
        box ? { into: box } : toMap ? { outOf: () => document.querySelector(`[data-leads-to="${from}"]`) ?? document.querySelector(`[data-leads-to^="${from}"]`) } : {},
      )
    },
    [navigate],
  )
}
