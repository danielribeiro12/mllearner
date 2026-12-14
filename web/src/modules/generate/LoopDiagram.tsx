import type { MouseEvent } from 'react'
import { KIND_COLORS, type Kind } from '../../components/colors'
import { useZoomTo } from '../zoom/useZoomTo'

export type LoopPhase = 'predict' | 'pick'

const STAGES: { id: string; title: string; sub: string; kind: Kind; phase: LoopPhase; to?: string }[] = [
  { id: 'text', title: 'Text so far', sub: 'tokens', kind: 'embed', phase: 'predict' },
  { id: 'model', title: 'GPT model', sub: 'click to look inside', kind: 'block', phase: 'predict', to: '/' },
  { id: 'probs', title: 'Probabilities', sub: 'one per word', kind: 'out', phase: 'predict' },
  { id: 'pick', title: 'Pick a word', sub: 'random draw', kind: 'out', phase: 'pick' },
]
const W = 150
const H = 54
const GAP = 46
const Y = 16

/** The generate loop as boxes and arrows; the active phase is lit. */
export function LoopDiagram({ phase }: { phase: LoopPhase }) {
  const zoomTo = useZoomTo()
  const width = STAGES.length * W + (STAGES.length - 1) * GAP
  const x = (i: number) => i * (W + GAP)
  const backY = Y + H + 34
  return (
    <svg className="loop-diagram" viewBox={`-4 0 ${width + 8} ${backY + 14}`} role="img" aria-label="The generate loop">
      <defs>
        <marker id="loop-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" fill="#6b6b78" />
        </marker>
      </defs>
      {STAGES.slice(1).map((_, i) => (
        <line key={i} className="loop-wire" x1={x(i) + W} y1={Y + H / 2} x2={x(i + 1) - 3} y2={Y + H / 2} markerEnd="url(#loop-arrow)" />
      ))}
      <path
        className={phase === 'pick' ? 'loop-wire back active' : 'loop-wire back'}
        d={`M${x(3) + W / 2},${Y + H} V${backY} H${x(0) + W / 2} V${Y + H + 3}`}
        markerEnd="url(#loop-arrow)"
      />
      <text className="loop-back-label" x={(x(0) + x(3) + W) / 2} y={backY - 6} textAnchor="middle">
        append the word, then run the model again
      </text>
      {STAGES.map((s, i) => {
        const c = KIND_COLORS[s.kind]
        const lit = s.phase === phase && (phase === 'pick' ? s.id === 'pick' : true)
        const go = (e: MouseEvent<SVGGElement>) => s.to && zoomTo(s.to, e.currentTarget, s.kind)
        return (
          <g key={s.id} className={s.to ? 'loop-stage link' : 'loop-stage'} onClick={go} role={s.to ? 'link' : undefined}>
            <rect
              x={x(i)}
              y={Y}
              width={W}
              height={H}
              rx={10}
              fill={c.bg}
              stroke={c.border}
              strokeWidth={lit ? 3 : 1.5}
              opacity={lit ? 1 : 0.55}
            />
            <text x={x(i) + W / 2} y={Y + 23} textAnchor="middle" className="loop-title" fill={c.ink}>
              {s.title}
            </text>
            <text x={x(i) + W / 2} y={Y + 41} textAnchor="middle" className="loop-sub" fill={c.ink}>
              {s.sub}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
