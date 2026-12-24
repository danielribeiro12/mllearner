import { rowOf } from '../components/display'
import { streamPoints, type Trace } from '../engine'

export interface Stop {
  point: string
  /** "Just the word", "Block 1 attention", ... */
  title: string
  /** Logit lens: next-word probabilities if the model stopped here. */
  lens: Float32Array
}

/**
 * Reads how one word's guess builds up out of the trace. Every number
 * comes from a traced event; this only picks rows.
 */
export function guessStops(trace: Trace, t: number): Stop[] {
  const v = trace.vocab.length
  const nLayer = [...trace.events.keys()].filter((id) => /^block\.\d+\.mlp\.residual$/.test(id)).length
  return streamPoints(nLayer).map(({ point }) => {
    const m = /^block\.(\d+)\.(attn|mlp)$/.exec(point)
    return {
      point,
      title: m ? `Block ${Number(m[1]) + 1} ${m[2] === 'attn' ? 'attention' : 'neurons'}` : 'Just the word',
      lens: rowOf(trace.get(`lens.${point}.probs`).data, v, t),
    }
  })
}
