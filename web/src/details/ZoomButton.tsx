import type { ReactNode } from 'react'
import { useDetail } from './useDetail'

/** The one sign for "there's more inside": a magnifying glass. Opens a zoomed-in view. */
export function ZoomButton({ to, children, onOpen }: { to: string; children: ReactNode; onOpen?(): void }) {
  const { open } = useDetail()
  return (
    <button
      type="button"
      className="btn small zoom-btn"
      onClick={() => {
        onOpen?.()
        open(to)
      }}
    >
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
        <circle cx="7" cy="7" r="4.7" />
        <path d="M10.6 10.6L14 14M7 5.2v3.6M5.2 7h3.6" />
      </svg>
      {children}
    </button>
  )
}
