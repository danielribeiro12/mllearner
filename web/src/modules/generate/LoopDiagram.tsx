import { useLayoutEffect, useRef, type MouseEvent } from 'react'
import { FlowDots } from '../../components/FlowDots'
import { usePrefersReducedMotion } from '../../components/usePrefersReducedMotion'
import { flowTimeline } from '../shared/flowTimeline'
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

/**
 * The generate loop as boxes and arrows; the active phase is lit. When a word
 * is picked, data packets (one per token) run probabilities → pick → back to
 * the text, then text → model → probabilities as the model runs again.
 */
export function LoopDiagram({ phase, n, run }: { phase: LoopPhase; n: number; run: string }) {
  const zoomTo = useZoomTo()
  const svg = useRef<SVGSVGElement>(null)
  const reduced = usePrefersReducedMotion()

  // Packets only run because the learner picked a word: on the pick, then on the run that follows it.
  const previous = useRef<LoopPhase>(phase)
  useLayoutEffect(() => {
    const afterPick = phase === 'pick' || previous.current === 'pick'
    previous.current = phase
    if (reduced || !svg.current || !afterPick) return
    const tl = flowTimeline(svg.current, [{ step: phase, label: phase }])
    tl.play(0)
    return () => {
      tl.progress(1).kill()
    }
  }, [phase, run, reduced])

  const width = STAGES.length * W + (STAGES.length - 1) * GAP
  const x = (i: number) => i * (W + GAP)
  const backY = Y + H + 34
  return (
    <svg ref={svg} className="loop-diagram" viewBox={`-4 0 ${width + 8} ${backY + 14}`} role="img" aria-label="The generate loop">
      <defs>
        <marker id="loop-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0,0 L10,5 L0,10 z" fill="#6b6b78" />
        </marker>
      </defs>
      {STAGES.slice(1).map((_, i) => {
        const d = `M${x(i) + W} ${Y + H / 2}H${x(i + 1) - 3}`
        return (
          <g key={i}>
            <path className="loop-wire" d={d} markerEnd="url(#loop-arrow)" />
            <FlowDots d={d} n={n} flow={i < 2 ? 'predict' : 'pick'} order={i < 2 ? i : 0} />
          </g>
        )
      })}
      <path
        className={phase === 'pick' ? 'loop-wire back active' : 'loop-wire back'}
        d={`M${x(3) + W / 2},${Y + H} V${backY} H${x(0) + W / 2} V${Y + H + 3}`}
        markerEnd="url(#loop-arrow)"
      />
      <FlowDots d={`M${x(3) + W / 2},${Y + H} V${backY} H${x(0) + W / 2} V${Y + H + 3}`} n={n} flow="pick" order={1} />
      <text className="loop-back-label" x={(x(0) + x(3) + W) / 2} y={backY - 6} textAnchor="middle">
        append the word, then run the model again
      </text>
      {STAGES.map((s, i) => {
        const c = KIND_COLORS[s.kind]
        const lit = s.phase === phase && (phase === 'pick' ? s.id === 'pick' : true)
        const go = (e: MouseEvent<SVGGElement>) => s.to && zoomTo(s.to, e.currentTarget)
        return (
          <g key={s.id} data-zoom-to={s.to} className={s.to ? 'loop-stage link' : 'loop-stage'} onClick={go} role={s.to ? 'link' : undefined}>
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
