import { TensorGrid } from '../../components/TensorGrid'
import { maxAbsFinite } from '../../components/colors'
import type { VizProps } from '../types'
import './embed.css'

/** Token embedding + position embedding = the residual stream's first value. */
export function EmbedView({ trace, scope }: VizProps) {
  const tok = trace.get(`${scope}.tok`)
  const pos = trace.get(`${scope}.pos`)
  const out = trace.get(`${scope}.out`)
  // One color range for all three grids, so equal colors mean equal values.
  const maxAbs = Math.max(maxAbsFinite(tok.data), maxAbsFinite(pos.data), maxAbsFinite(out.data))
  const grid = (label: string, e: typeof tok) => (
    <TensorGrid label={label} data={e.data} shape={e.shape} rowTokens={trace.tokens} maxAbs={maxAbs} />
  )

  return (
    <div className="embed-view">
      <div data-step="tok">{grid('Token embedding', tok)}</div>
      <span className="embed-op" data-step="pos" aria-hidden>+</span>
      <div data-step="pos">{grid('Position embedding', pos)}</div>
      <span className="embed-op" data-step="out" aria-hidden>=</span>
      <div data-step="out">{grid('Embedding output', out)}</div>
    </div>
  )
}
