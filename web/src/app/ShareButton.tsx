import { useEffect, useState } from 'react'
import { writeExperiment } from '../store/shareUrl'
import { useViewStore } from '../store/viewStore'

/** Copies a link that reopens this view with the same sentence and switches. */
export function ShareButton() {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  const share = async () => {
    // Built from the store: the address bar lags a moment behind edits.
    const { text, knockouts } = useViewStore.getState()
    const { origin, pathname, search } = window.location
    const link = origin + pathname + writeExperiment(search, { text, knockouts })
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      // No clipboard access (an insecure page or a refused permission): let them copy it by hand.
      window.prompt('Copy this link', link)
    }
  }
  return (
    <button type="button" className="btn small share" onClick={() => void share()} title="Copy a link to this sentence, switches and page">
      <span aria-live="polite">{copied ? 'Link copied' : 'Copy link'}</span>
    </button>
  )
}
