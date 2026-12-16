import { useRef, type CSSProperties, type ReactNode } from 'react'
import { KIND_COLORS, type Kind } from '../../components/colors'
import { useZoomTo } from './useZoomTo'
import './zoom.css'

interface ZoomBoxProps {
  kind: Kind
  title: string
  subtitle?: string
  to: string
  children?: ReactNode
}

/** A clickable diagram box that zooms into the part it names. */
export function ZoomBox({ kind, title, subtitle, to, children }: ZoomBoxProps) {
  const zoomTo = useZoomTo()
  const ref = useRef<HTMLButtonElement>(null)
  const c = KIND_COLORS[kind]
  const style = { '--kind-bg': c.bg, '--kind-border': c.border, '--kind-ink': c.ink } as CSSProperties
  return (
    <button type="button" ref={ref} className="zoom-box" style={style} data-zoom-to={to} onClick={() => zoomTo(to, ref.current)}>
      <span className="zoom-box-title">{title}</span>
      {subtitle && <span className="zoom-box-sub">{subtitle}</span>}
      {children}
      <span className="zoom-box-hint">Zoom in ›</span>
    </button>
  )
}
