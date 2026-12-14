import { useMemo, useState } from 'react'
import { divergingColor, maxAbsFinite } from '../../components/colors'

interface NetworkDiagramProps {
  /** One token's values at each layer. */
  input: ArrayLike<number>
  pre: ArrayLike<number>
  post: ArrayLike<number>
  output: ArrayLike<number>
  /** [in, hidden] and [hidden, out] weights, row-major. */
  wUp: ArrayLike<number>
  wDown: ArrayLike<number>
}

type Col = 'in' | 'pre' | 'post' | 'out'
interface Hover {
  col: Col
  i: number
}

const H = 560
const TOP = 46
const SPAN = H - TOP - 14
const X: Record<Col, number> = { in: 80, pre: 330, post: 450, out: 700 }
const W = 800

const yAt = (i: number, n: number) => TOP + ((i + 0.5) * SPAN) / n

/**
 * The feed-forward network as a classic neural-network diagram. Nodes are one
 * token's activations (blue negative, red positive); edges are weights, with
 * color for sign and opacity for size. Hover a node to trace its connections.
 */
export function NetworkDiagram({ input, pre, post, output, wUp, wDown }: NetworkDiagramProps) {
  const [hover, setHover] = useState<Hover | null>(null)
  const nIn = input.length
  const nHid = pre.length
  const nOut = output.length
  const upMax = maxAbsFinite(wUp)
  const downMax = maxAbsFinite(wDown)
  const colors = useMemo(
    () => ({ in: divergingColor(maxAbsFinite(input)), pre: divergingColor(maxAbsFinite(pre)), post: divergingColor(maxAbsFinite(post)), out: divergingColor(maxAbsFinite(output)) }),
    [input, pre, post, output],
  )

  const touches = (col: Col, i: number, otherCol: Col, j: number) =>
    hover !== null && ((hover.col === col && hover.i === i) || (hover.col === otherCol && hover.i === j))

  const edges = []
  for (let i = 0; i < nIn; i++) {
    for (let j = 0; j < nHid; j++) {
      const w = wUp[i * nHid + j]
      const on = touches('in', i, 'pre', j) || touches('in', i, 'post', j)
      edges.push(
        <line key={`u${i}-${j}`} x1={X.in} y1={yAt(i, nIn)} x2={X.pre} y2={yAt(j, nHid)} stroke={w < 0 ? '#2166ac' : '#b2182b'}
          strokeOpacity={hover ? (on ? 0.15 + 0.85 * (Math.abs(w) / upMax) : 0.015) : 0.03 + 0.4 * (Math.abs(w) / upMax)} strokeWidth={on ? 1.4 : 0.7} />,
      )
    }
  }
  for (let j = 0; j < nHid; j++) {
    for (let o = 0; o < nOut; o++) {
      const w = wDown[j * nOut + o]
      const on = touches('post', j, 'out', o) || touches('pre', j, 'out', o)
      edges.push(
        <line key={`d${j}-${o}`} x1={X.post} y1={yAt(j, nHid)} x2={X.out} y2={yAt(o, nOut)} stroke={w < 0 ? '#2166ac' : '#b2182b'}
          strokeOpacity={hover ? (on ? 0.15 + 0.85 * (Math.abs(w) / downMax) : 0.015) : 0.03 + 0.4 * (Math.abs(w) / downMax)} strokeWidth={on ? 1.4 : 0.7} />,
      )
    }
  }

  const nodes = (col: Col, values: ArrayLike<number>, r: number) =>
    Array.from({ length: values.length }, (_, i) => (
      <circle
        key={`${col}${i}`}
        cx={X[col]}
        cy={yAt(i, values.length)}
        r={hover?.col === col && hover.i === i ? r + 2 : r}
        fill={colors[col](values[i])}
        stroke="#3c3c46"
        strokeWidth={0.7}
        onMouseEnter={() => setHover({ col, i })}
      />
    ))

  const describe = (h: Hover) => {
    const f = (v: number) => v.toFixed(3).replace('-', '−')
    if (h.col === 'in') return `input ${h.i} = ${f(input[h.i])}`
    if (h.col === 'out') return `output ${h.i} = ${f(output[h.i])}`
    return `hidden unit ${h.i}: ${f(pre[h.i])} before GELU → ${f(post[h.i])} after`
  }

  return (
    <div className="network">
      <svg width={W} height={H} role="img" aria-label="Feed-forward network diagram" onMouseLeave={() => setHover(null)}>
        <text x={X.in} y={18} textAnchor="middle" className="nn-col">input · {nIn}</text>
        <text x={X.pre} y={18} textAnchor="middle" className="nn-col">hidden · {nHid}</text>
        <text x={X.post} y={18} textAnchor="middle" className="nn-col">after GELU</text>
        <text x={X.out} y={18} textAnchor="middle" className="nn-col">output · {nOut}</text>
        <text x={(X.in + X.pre) / 2} y={34} textAnchor="middle" className="nn-w">W_up (16 × 64)</text>
        <text x={(X.post + X.out) / 2} y={34} textAnchor="middle" className="nn-w">W_down (64 × 16)</text>
        {edges}
        {Array.from({ length: nHid }, (_, j) => (
          <line key={`g${j}`} x1={X.pre} y1={yAt(j, nHid)} x2={X.post} y2={yAt(j, nHid)} stroke="#e2a06a" strokeWidth={1} />
        ))}
        {nodes('in', input, 9)}
        {nodes('pre', pre, 3.6)}
        {nodes('post', post, 3.6)}
        {nodes('out', output, 9)}
      </svg>
      <p className="nn-status" aria-live="polite">
        {hover ? describe(hover) : 'Hover a node to follow its connections. Edge color = weight sign, opacity = weight size.'}
      </p>
    </div>
  )
}
