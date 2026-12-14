import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import { KIND_COLORS, type Kind } from '../../components/colors'
import { useViewStore } from '../../store/viewStore'

/**
 * Navigate to a zoom level. Given the clicked element, the next view grows out
 * of it; without one, the move animates as a zoom out.
 */
export function useZoomTo() {
  const navigate = useNavigate()
  const setZoom = useViewStore((s) => s.setZoom)
  return useCallback(
    (to: string, from?: Element | null, kind: Kind = 'model') => {
      if (from) {
        const r = from.getBoundingClientRect()
        setZoom({ dir: 'in', rect: { x: r.left, y: r.top, width: r.width, height: r.height }, color: KIND_COLORS[kind].bg })
      } else {
        setZoom({ dir: 'out' })
      }
      navigate(to)
    },
    [navigate, setZoom],
  )
}
