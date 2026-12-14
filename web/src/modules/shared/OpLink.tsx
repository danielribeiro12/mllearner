import { useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { paths } from '../routes'
import { useZoomTo } from '../zoom/useZoomTo'
import './views.css'

/**
 * An operator symbol (×, +, →) that zooms into the op it stands for.
 * `event` is relative to the current view's scope, e.g. "head.0.scores".
 */
export function OpLink({ event, children, note }: { event: string; children: ReactNode; note?: string }) {
  const { pathname } = useLocation()
  const zoomTo = useZoomTo()
  const ref = useRef<HTMLButtonElement>(null)
  return (
    <button
      type="button"
      ref={ref}
      className="sym op-link"
      title="Zoom into this operation"
      onClick={() => zoomTo(paths.op(pathname, event), ref.current, 'op')}
    >
      <span className="sym-glyph">{children}</span>
      {note && <span className="sym-note">{note}</span>}
      <span className="op-link-hint">zoom</span>
    </button>
  )
}
