import { FlowDots } from '../../components/FlowDots'
import './views.css'

interface FlowArrowProps {
  /** Tokens: one data packet each. */
  n: number
  flow?: string
  order?: number
  note?: string
}

const W = 46

/** An HTML-flow arrow (→) between terms that carries data packets in a flow timeline. */
export function FlowArrow({ n, flow, order, note }: FlowArrowProps) {
  const d = `M4 12H${W - 8}`
  return (
    <span className="sym flow-arrow" data-flow={flow} data-order={order}>
      <svg className="flow-dots-html" width={W} height={24} aria-hidden>
        <path d={d} className="flow-arrow-line" />
        <path d={`M${W - 10} 7L${W - 3} 12L${W - 10} 17z`} className="flow-arrow-head" />
        <FlowDots d={d} n={n} flow={flow} order={order} />
      </svg>
      {note && <span className="sym-note">{note}</span>}
    </span>
  )
}
