import { tokenColor } from './colors'
import './components.css'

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
 * timeline moves from the start of the path to its end. Hidden until then.
 */
export function FlowDots({ d, n, flow, order }: FlowDotsProps) {
  return (
    <g className="flow-dots" data-flow={flow} data-order={order} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={d} pathLength={1} style={{ stroke: tokenColor(i) }} />
      ))}
    </g>
  )
}
