import { tokenColor } from '../../components/colors'
import { formatPct } from '../../components/display'

interface AttentionLinesProps {
  tokens: readonly string[]
  /** Attention weights [T × T], row = query, column = key. */
  weights: Float32Array
  selected: number
  onSelect(i: number): void
}

const ROW = 26
const LEFT = 92
const RIGHT = 248

/**
 * Who reads from whom: queries on the right, keys on the left, one line per
 * pair with thickness set by the attention weight. The selected query's lines
 * are drawn strongly; the others faintly.
 */
export function AttentionLines({ tokens, weights, selected, onSelect }: AttentionLinesProps) {
  const T = tokens.length
  const y = (i: number) => 30 + i * ROW
  const lines = []
  for (let q = 0; q < T; q++) {
    for (let k = 0; k <= q; k++) {
      const w = weights[q * T + k]
      const strong = q === selected
      lines.push(
        <path
          key={`${q}-${k}`}
          d={`M${RIGHT - 8} ${y(q)}C${(LEFT + RIGHT) / 2} ${y(q)} ${(LEFT + RIGHT) / 2} ${y(k)} ${LEFT + 8} ${y(k)}`}
          fill="none"
          stroke={tokenColor(q)}
          strokeWidth={strong ? 1 + 9 * w : 0.5 + 2 * w}
          strokeOpacity={strong ? 0.25 + 0.75 * w : 0.07 + 0.2 * w}
        />,
      )
    }
  }
  return (
    <svg className="attention-lines" width={RIGHT + 120} height={y(T - 1) + 20} role="img" aria-label="Attention weights as lines between tokens">
      <text x={LEFT} y={12} textAnchor="end" className="al-head">keys (read from)</text>
      <text x={RIGHT} y={12} className="al-head">queries (reader)</text>
      {lines}
      {tokens.map((t, i) => (
        <g key={i}>
          <text x={LEFT} y={y(i) + 4} textAnchor="end" fill={tokenColor(i)} className="al-token">
            {t}
            {i <= selected && <tspan className="al-weight"> {formatPct(weights[selected * T + i])}</tspan>}
          </text>
          <text
            x={RIGHT}
            y={y(i) + 4}
            fill={tokenColor(i)}
            className={i === selected ? 'al-token al-query selected' : 'al-token al-query'}
            onClick={() => onSelect(i)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(i)}
          >
            {i === selected ? `▸ ${t}` : t}
          </text>
        </g>
      ))}
    </svg>
  )
}
