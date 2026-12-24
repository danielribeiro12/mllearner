/** Pieces shared by the wide (ArchitectureDiagram) and phone (VerticalDiagram) drawings of the model. */
import { useContext, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { KIND_COLORS } from '../../components/colors'
import { formatPct, rowOf, topK } from '../../components/display'
import { FlowDots } from '../../components/FlowDots'
import { useBaseline } from '../../components/knockouts'
import { HeatmapCells } from '../../components/MiniHeatmap'
import type { Trace } from '../../engine'
import { useZoomTo } from '../zoom/useZoomTo'
import type { Part } from './parts'
import { PLUS_R, TokenCount } from './diagramShared'

export function PartG({ part, order, children }: { part: Part; order?: number; children: ReactNode }) {
  const zoomTo = useZoomTo()
  const go = (e: MouseEvent<SVGGElement> | KeyboardEvent<SVGGElement>) => zoomTo(part.to, e.currentTarget)
  return (
    <g
      className="part"
      data-zoom-to={part.to}
      data-flow={part.flow}
      data-order={order}
      tabIndex={0}
      role="link"
      aria-label={`${part.title}. Zoom in.`}
      onClick={go}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          go(e)
        }
      }}
    >
      {children}
    </g>
  )
}

export function Box({ x, y, w, h, part, children }: { x: number; y: number; w: number; h: number; part: Part; children?: ReactNode }) {
  const c = KIND_COLORS[part.kind]
  const tall = h >= 60
  const titleY = tall ? y + 22 : part.sub ? y + h / 2 - 3 : y + h / 2 + 4.5
  return (
    <>
      <rect className="box" x={x} y={y} width={w} height={h} rx={8} fill="#fff" stroke={c.border} strokeWidth={1} />
      <FlashRing x={x} y={y} w={w} h={h} rx={8} />
      <rect x={x + 12} y={titleY - 8} width={7} height={7} rx={1.5} fill={c.ink} />
      <text x={x + 25} y={titleY} className="box-title">
        {part.title}
      </text>
      {part.sub && (
        <text x={x + 25} y={tall ? y + 38 : y + h / 2 + 13} className="box-sub">
          {part.sub}
        </text>
      )}
      {children}
    </>
  )
}

/** Glows when data arrives at a box: flash = computed. Invisible until a flow timeline flashes it. */
export function FlashRing({ x, y, w, h, rx }: { x: number; y: number; w: number; h: number; rx: number }) {
  return <rect className="flash-ring" x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={rx + 3} />
}

export function Plus({ cx, cy, flow, order }: { cx: number; cy: number; flow: string; order?: number }) {
  return (
    <g data-flow={flow} data-order={order} pointerEvents="none">
      <circle className="flash-ring" cx={cx} cy={cy} r={PLUS_R + 4} />
      <circle cx={cx} cy={cy} r={PLUS_R} fill="#fff" stroke="#a8a29e" strokeWidth={1} />
      <path d={`M${cx - 4.5} ${cy}H${cx + 4.5}M${cx} ${cy - 4.5}V${cy + 4.5}`} stroke="#44403c" strokeWidth={1.4} />
    </g>
  )
}

/** An arrow along which data flows; `off` wires (knocked out) carry no packets. */
export function Wire({ d, flow, order, off }: { d: string; flow: string; order?: number; off?: boolean }) {
  const n = useContext(TokenCount)
  return (
    <>
      <path data-flow={flow} data-order={order} d={d} className="wire" markerEnd="url(#arrow)" />
      {!off && <FlowDots d={d} n={n} flow={flow} order={order} />}
    </>
  )
}

/** The thumbnail of a part's output tensor, fitted into a box height. */
export function Thumb({ trace, id, x, y, maxH, maxW = 150, flow, order }: { trace: Trace; id: string; x: number; y: number; maxH: number; maxW?: number; flow?: string; order?: number }) {
  const e = trace.get(id)
  const rows = e.shape.length === 1 ? 1 : e.shape[0]
  const cols = e.shape[e.shape.length - 1]
  const cell = Math.min(6, maxH / rows, maxW / cols)
  return (
    <g data-flow={flow} data-order={order}>
      <HeatmapCells data={e.data} shape={e.shape} cell={cell} x={x} y={y} />
    </g>
  )
}

/** The arrowhead every Wire ends in. */
export function ArrowMarker() {
  return (
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" fill="#a8a29e" />
      </marker>
    </defs>
  )
}

/** The model's top guesses for the next word, with ticks at their usual values while something is switched off. */
export function Prediction({ part, trace, x, y, w, h, order }: { part: Part; trace: Trace; x: number; y: number; w: number; h: number; order: number }) {
  const baseline = useBaseline()
  const last = trace.tokens.length - 1
  const probs = rowOf(trace.get('probs').data, trace.vocab.length, last)
  const normal = baseline && rowOf(baseline.get('probs').data, trace.vocab.length, last)
  const BAR = 150
  const barX = x + 84
  return (
    <PartG part={part} order={order}>
      <rect className="box" x={x} y={y} width={w} height={h} rx={10} fill="#fff" stroke={KIND_COLORS.out.border} strokeWidth={1} />
      <FlashRing x={x} y={y} w={w} h={h} rx={10} />
      <rect x={x + 14} y={y + 16} width={7} height={7} rx={1.5} fill={KIND_COLORS.out.ink} />
      <text x={x + 27} y={y + 24} className="box-title">
        Next-token prediction
      </text>
      <text x={x + 27} y={y + 41} className="box-sub">
        {normal ? 'ticks: with nothing switched off' : `after “${trace.tokens[last]}”`}
      </text>
      {topK(probs, 5).map((v, k) => {
        const by = y + 60 + k * 21
        return (
          <g key={v}>
            <text x={barX - 10} y={by + 10} textAnchor="end" className="bar-label">
              {trace.vocab[v]}
            </text>
            <rect x={barX} y={by} width={BAR} height={12} rx={2} fill="#f1f0ee" />
            <rect x={barX} y={by} width={Math.max(probs[v] * BAR, 1.5)} height={12} rx={2} fill={k === 0 ? '#c2410c' : '#a8a29e'} />
            {normal && <rect className="normal-tick" x={barX + normal[v] * BAR - 1} y={by - 2} width={2} height={16} />}
            <text x={barX + BAR + 8} y={by + 10} className="bar-value">
              {formatPct(probs[v])}
              {normal && ` (was ${formatPct(normal[v])})`}
            </text>
          </g>
        )
      })}
      <text x={x + w - 14} y={y + h - 12} className="card-link" textAnchor="end">
        Generate text ›
      </text>
    </PartG>
  )
}
