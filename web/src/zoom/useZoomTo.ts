import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import { withDetail, writeExperiment } from '../store/shareUrl'
import { useViewStore } from '../store/viewStore'

/**
 * Navigate to a zoom level. Given the clicked element, the camera flies into
 * it; without one, the camera finds the way from the boxes on screen. The
 * sentence and switches stay in the URL (see store/shareUrl.ts).
 */
export function useZoomTo() {
  const navigate = useNavigate()
  const setZoom = useViewStore((s) => s.setZoom)
  return useCallback(
    (to: string, from?: Element | null) => {
      if (from) {
        const r = from.getBoundingClientRect()
        setZoom({ rect: { x: r.left, y: r.top, width: r.width, height: r.height } })
      } else {
        setZoom(null)
      }
      const { text, knockouts } = useViewStore.getState()
      navigate({ pathname: to, search: writeExperiment(withDetail(window.location.search, null), { text, knockouts }) })
    },
    [navigate, setZoom],
  )
}
