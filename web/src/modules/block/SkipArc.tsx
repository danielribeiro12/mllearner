import { useEffect, useState, type RefObject } from 'react'
import { FlowDots } from '../../components/FlowDots'

/**
 * Draws the residual (skip) connection over a sublayer row: from the top of
 * the input grid, over the branch, down into the ⊕. Measured from the DOM so
 * it follows the layout.
 */
interface SkipArcProps {
  container: RefObject<HTMLElement | null>
  from: RefObject<HTMLElement | null>
  to: RefObject<HTMLElement | null>
  /** Data packets (one per token) for a flow timeline. */
  n: number
  flow?: string
  order?: number
}

export function SkipArc({ container, from, to, n, flow, order }: SkipArcProps) {
  const [geo, setGeo] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null)

  // A passive effect: the container is our parent, and parent refs attach after child layout effects.
  useEffect(() => {
    const box = container.current
    if (!box) return
    const measure = () => {
      if (!from.current || !to.current) return
      const c = box.getBoundingClientRect()
      const a = from.current.getBoundingClientRect()
      const b = to.current.getBoundingClientRect()
      // Screen rects shrink with any zoom in flight; layout units don't.
      const k = box.offsetWidth ? c.width / box.offsetWidth : 1
      setGeo({
        x1: (a.left + a.width / 2 - c.left) / k + box.scrollLeft,
        y1: (a.top - c.top) / k,
        x2: (b.left + b.width / 2 - c.left) / k + box.scrollLeft,
        y2: (b.top - c.top) / k,
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(box)
    return () => ro.disconnect()
  }, [container, from, to])

  if (!geo) return null
  const top = 18
  return (
    <svg className="skip-arc" aria-hidden width="100%" height="100%">
      <defs>
        <marker id="skip-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0L10 5L0 10z" fill="#c0569b" />
        </marker>
      </defs>
      <path d={`M${geo.x1} ${geo.y1 - 4}V${top}H${geo.x2}V${geo.y2 - 4}`} markerEnd="url(#skip-arrow)" />
      <FlowDots d={`M${geo.x1} ${geo.y1 - 4}V${top}H${geo.x2}V${geo.y2 - 4}`} n={n} flow={flow} order={order} />
      <text x={(geo.x1 + geo.x2) / 2} y={top - 5} textAnchor="middle">
        residual (skip) connection: the input is added back unchanged
      </text>
    </svg>
  )
}
