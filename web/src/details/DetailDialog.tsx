import { useEffect, useRef, type ReactNode } from 'react'

export interface Detail {
  /** Name in the URL: ?zoom=<id>. */
  id: string
  /** The button that opens it. */
  label: string
  title: string
  /** What this is, in a sentence or two. */
  lead: ReactNode
  body: ReactNode
}

/** A zoomed-in view, over the page it belongs to. */
export function DetailDialog({ detail, onClose, closeLabel = 'Zoom out' }: { detail: Detail; onClose(): void; closeLabel?: string }) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    el.showModal()
    // Start at the top, not at the first button.
    el.querySelector<HTMLElement>('#detail-title')?.focus()
    return () => el.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="detail"
      aria-labelledby="detail-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        // The backdrop belongs to the dialog element itself.
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="detail-body">
        <div className="detail-head">
          <h2 id="detail-title" tabIndex={-1}>{detail.title}</h2>
          <button type="button" className="btn small" onClick={onClose}>
            {closeLabel}
          </button>
        </div>
        <p className="panel-hint">{detail.lead}</p>
        {detail.body}
      </div>
    </dialog>
  )
}
