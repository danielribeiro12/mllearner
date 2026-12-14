import { useState } from 'react'
import { formatPct, topK } from '../../components/display'
import type { Stop } from './journey'

const W = 620
const H = 210
const M = { top: 16, right: 130, bottom: 44, left: 44 }
const SHORT: Record<string, string> = { Embeddings: 'embed' }

/** How likely the final answer is after each step: one line, hover a point for its top guess. */
export function LensChart({ stops, vocab, answer }: { stops: Stop[]; vocab: readonly string[]; answer: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const iw = W - M.left - M.right
  const ih = H - M.top - M.bottom
  const x = (i: number) => M.left + (stops.length === 1 ? iw / 2 : (i / (stops.length - 1)) * iw)
  const y = (p: number) => M.top + (1 - p) * ih
  const pts = stops.map((s, i) => ({ x: x(i), y: y(s.lens[answer]), p: s.lens[answer] }))
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join('')
  const last = pts.at(-1)!
  const step = iw / Math.max(1, stops.length - 1)

  return (
    <div className="lens-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Probability of “${vocab[answer]}” after each step`}>
        {[0, 0.5, 1].map((g) => (
          <g key={g}>
            <line x1={M.left} x2={M.left + iw} y1={y(g)} y2={y(g)} className="grid" />
            <text x={M.left - 8} y={y(g) + 4} textAnchor="end" className="axis">
              {g * 100}%
            </text>
          </g>
        ))}
        {stops.map((s, i) => (
          <text key={s.point} x={x(i)} y={H - M.bottom + 18} textAnchor="middle" className="axis">
            {(SHORT[s.title] ?? s.title.replace('Block ', 'B').replace('attention', 'attn').replace('feed-forward', 'ffn'))}
          </text>
        ))}
        {hover !== null && <line x1={pts[hover].x} x2={pts[hover].x} y1={M.top} y2={M.top + ih} className="crosshair" />}
        <path d={d} className="line" />
        {pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={hover === i ? 5.5 : 4} className="dot" />
        ))}
        <text x={last.x + 10} y={last.y + 4} className="end-label">
          “{vocab[answer]}” {formatPct(last.p)}
        </text>
        {pts.map((p, i) => (
          <rect
            key={i}
            x={p.x - step / 2}
            y={M.top}
            width={step}
            height={ih}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          />
        ))}
      </svg>
      {hover !== null && (
        <div className="lens-tip" style={{ left: `${(pts[hover].x / W) * 100}%`, top: `${(pts[hover].y / H) * 100}%` }}>
          <b>After {stops[hover].title.toLowerCase()}</b>
          <div>
            “{vocab[answer]}”: {formatPct(pts[hover].p)}
          </div>
          <div className="muted">
            top guess: {vocab[topK(stops[hover].lens, 1)[0]]} {formatPct(stops[hover].lens[topK(stops[hover].lens, 1)[0]])}
          </div>
        </div>
      )}
    </div>
  )
}
