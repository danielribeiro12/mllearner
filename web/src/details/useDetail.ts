import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { DETAIL_PARAM, withDetail } from '../store/shareUrl'

/** Where the click was that opened the current view, so its window can grow from there. */
let openedFrom: { x: number; y: number } | null = null
export const zoomOrigin = () => openedFrom

/**
 * The open zoomed-in view. It lives in the URL, so the back button zooms out
 * and a copied link opens it.
 */
export function useDetail() {
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const openedHere = (state as { zoomed?: boolean } | null)?.zoomed === true
  const open = useCallback(
    (id: string, from?: { x: number; y: number }) => {
      openedFrom = from ?? null
      void navigate({ pathname, search: withDetail(window.location.search, id) }, { state: { zoomed: true } })
    },
    [navigate, pathname],
  )
  const close = useCallback(() => {
    // Opened by a click: step back over it. Opened by a link: there's nothing to step back to.
    if (openedHere) void navigate(-1)
    else void navigate({ pathname, search: withDetail(window.location.search, null) }, { replace: true })
  }, [navigate, pathname, openedHere])
  return { id: new URLSearchParams(search).get(DETAIL_PARAM), open, close }
}
