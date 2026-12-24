import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { knockoutUnits, type ModelWeights } from '../engine'
import { readExperiment, writeExperiment } from './shareUrl'
import { useViewStore } from './viewStore'

/** Wait for a pause in edits: browsers limit how often a page may rewrite its URL. */
const DELAY_MS = 250

/** Puts the experiment from a shared link into the view store. Runs once, just before the first render of the model. */
export function openSharedExperiment(weights: ModelWeights) {
  const { n_layer, n_head } = weights.config
  const e = readExperiment(window.location.search, knockoutUnits(n_layer, n_head))
  if (e.text !== null) useViewStore.getState().setText(e.text)
  useViewStore.getState().setKnockouts(e.knockouts)
}

/**
 * Keeps the URL showing the experiment on screen. After the page has loaded
 * the store is the truth, so going back a zoom level keeps the sentence and
 * switches instead of undoing them.
 */
export function useShareUrl(ready: boolean) {
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const text = useViewStore((s) => s.text)
  const knockouts = useViewStore((s) => s.knockouts)
  useEffect(() => {
    if (!ready) return
    const want = writeExperiment(search, { text, knockouts })
    if (want === search) return
    const timer = window.setTimeout(() => void navigate({ pathname, search: want }, { replace: true, state: state as unknown }), DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [ready, pathname, search, state, text, knockouts, navigate])
}
