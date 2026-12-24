import { scaleLinear } from 'd3-scale'
import { formatNum } from '../components/display'

const W = 340
const H = 230
const M = { l: 40, r: 14, t: 14, b: 40 }

/** GELU: every (before, after) pair in this layer traces out its curve; one neuron is marked. */
export function BendChart({ before, after, picked }: { before: Float32Array; after: Float32Array; picked: number }) {
  const x = scaleLinear().domain([Math.min(...before, -1), Math.max(...before, 1)]).nice().range([M.l, W - M.r])
  const y = scaleLinear().domain([Math.min(...after, -0.5), Math.max(...after, 1)]).nice().range([H - M.b, M.t])
  return (
    <svg className="bend-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Before ${formatNum(before[picked])}, after ${formatNum(after[picked])}`}>
      <line x1={M.l} x2={W - M.r} y1={y(0)} y2={y(0)} className="axis" />
      <line x1={x(0)} x2={x(0)} y1={M.t} y2={H - M.b} className="axis" />
      {x.ticks(5).map((t) => (
        <text key={t} x={x(t)} y={H - M.b + 16} textAnchor="middle">{String(t).replace('-', '−')}</text>
      ))}
      {y.ticks(4).map((t) => (
        <text key={t} x={M.l - 8} y={y(t) + 4} textAnchor="end">{String(t).replace('-', '−')}</text>
      ))}
      <text x={(M.l + W - M.r) / 2} y={H - 4} textAnchor="middle">total going in</text>
      {Array.from(before, (v, i) => (
        <circle key={i} cx={x(v)} cy={y(after[i])} r={2} className="dot" />
      ))}
      <circle cx={x(before[picked])} cy={y(after[picked])} r={6} className="dot picked" />
    </svg>
  )
}
