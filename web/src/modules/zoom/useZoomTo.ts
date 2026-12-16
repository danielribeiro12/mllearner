import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import { useViewStore } from '../../store/viewStore'

/**
 * Navigate to a zoom level. Given the clicked element, the camera flies into
 * it; without one, the camera finds the way from the boxes on screen.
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
      navigate(to)
    },
    [navigate, setZoom],
  )
}
