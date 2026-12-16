import { tokenColor } from './colors'
import './components.css'

/** Just before the start of the wire: off it, so not drawn (see flowTimeline.ts). */
const HIDDEN = 0.03

interface FlowDotsProps {
  /** The wire's path, drawn in the direction data moves. */
  d: string
  /** One dot per token, in that token's color. */
  n: number
  /** Timeline step and order within it; see flowTimeline(). */
  flow?: string
  order?: number
}

/**
 * Data packets for one wire: a train of token-colored dots that a flow
 * timeline moves from the start of the path to its end. Off the wire (so not drawn) until then.
 */
export function FlowDots({ d, n, flow, order }: FlowDotsProps) {
  return (
    <g className="flow-dots" data-flow={flow} data-order={order} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={d} pathLength={1} strokeDashoffset={HIDDEN} style={{ stroke: tokenColor(i) }} />
      ))}
    </g>
  )
}
