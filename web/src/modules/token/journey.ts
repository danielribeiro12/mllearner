import { rowOf } from '../../components/display'
import { streamPoints, type Trace } from '../../engine'
import { layerCount } from '../model/parts'
import { paths } from '../routes'

export interface Stop {
  point: string
  /** "Embeddings", "Block 1 attention", ... */
  title: string
  path: string
  /** The token's vector on the stream after this step. */
  vector: Float32Array
  /** Length of the edit this step added (null for the embeddings, which start the stream). */
  edit: number | null
  /** Length of the vector after this step. */
  size: number
  /** Logit lens: next-word probabilities if the model stopped here. */
  lens: Float32Array
}

/**
 * Reads one token's path up the residual stream out of the trace. Every number
 * comes from a traced event; this only picks rows.
 */
export function journey(trace: Trace, t: number): Stop[] {
  const nLayer = layerCount(trace.events.keys())
  const v = trace.vocab.length
  return streamPoints(nLayer).map(({ point, stream }) => {
    const e = trace.get(stream)
    const d = e.shape[1]
    const m = /^block\.(\d+)\.(attn|mlp)$/.exec(point)
    const b = m ? Number(m[1]) : 0
    const sizeId = m ? `${point}.stream_size` : 'embed.stream_size'
    return {
      point,
      title: m ? `Block ${b + 1} ${m[2] === 'attn' ? 'attention' : 'feed-forward'}` : 'Embeddings',
      path: m ? (m[2] === 'attn' ? paths.attention(b) : paths.mlp(b)) : paths.embed,
      vector: rowOf(e.data, d, t),
      edit: m ? trace.get(`${point}.edit_size`).data[t] : null,
      size: trace.get(sizeId).data[t],
      lens: rowOf(trace.get(`lens.${point}.probs`).data, v, t),
    }
  })
}
