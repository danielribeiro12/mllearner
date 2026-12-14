import { scaleLinear } from 'd3-scale'
import { tokenColor } from '../../components/colors'

interface GeluScatterProps {
  /** All hidden pre-activations [T × H] and their GELU outputs, from the trace. */
  pre: Float32Array
  post: Float32Array
  hidden: number
  selected: number
}

const W = 300
const H = 230
const M = { l: 36, r: 10, t: 10, b: 30 }

/** Every (before, after) pair the GELU produced for this sentence; the dots trace out its curve. */
export function GeluScatter({ pre, post, hidden, selected }: GeluScatterProps) {
  let lo = 0
  let hi = 0
  for (const v of pre) {
    lo = Math.min(lo, v)
    hi = Math.max(hi, v)
  }
  const x = scaleLinear().domain([lo, hi]).nice().range([M.l, W - M.r])
  const yMax = Math.max(...post, 0.5)
  const y = scaleLinear().domain([Math.min(...post, -0.2), yMax]).nice().range([H - M.b, M.t])
  const dots = []
  for (let i = 0; i < pre.length; i++) {
    const mine = Math.floor(i / hidden) === selected
    dots.push(<circle key={i} cx={x(pre[i])} cy={y(post[i])} r={mine ? 3.2 : 2} fill={mine ? tokenColor(selected) : '#b8b8c4'} opacity={mine ? 1 : 0.6} />)
  }
  // Draw the selected token's dots last so they sit on top.
  dots.sort((a, b) => Number(a.props.r) - Number(b.props.r))
  return (
    <svg width={W} height={H} className="gelu-scatter" role="img" aria-label="GELU input versus output">
      <line x1={x(0)} x2={x(0)} y1={M.t} y2={H - M.b} className="axis-zero" />
      <line x1={M.l} x2={W - M.r} y1={y(0)} y2={y(0)} className="axis-zero" />
      {x.ticks(5).map((t) => (
        <text key={`x${t}`} x={x(t)} y={H - 12} textAnchor="middle" className="tick">{t}</text>
      ))}
      {y.ticks(4).map((t) => (
        <text key={`y${t}`} x={M.l - 6} y={y(t) + 4} textAnchor="end" className="tick">{t}</text>
      ))}
      <text x={W - M.r} y={H - 1} textAnchor="end" className="tick">before GELU</text>
      {dots}
    </svg>
  )
}
