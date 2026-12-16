import { createContext, useContext, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { KIND_COLORS, tokenColor } from '../../components/colors'
import { formatPct, rowOf, topK } from '../../components/display'
import { FlowDots } from '../../components/FlowDots'
import { KnockSwitch } from '../../components/KnockSwitch'
import { unitLabel, useBaseline } from '../../components/knockouts'
import { HeatmapCells } from '../../components/MiniHeatmap'
import type { Trace } from '../../engine'
import { useViewStore } from '../../store/viewStore'
import { useZoomTo } from '../zoom/useZoomTo'
import type { Part } from './parts'
import { layerCount, modelParts } from './parts'

/** Geometry: the residual stream runs up the lane at x = LANE; flow is bottom to top. */
const W = 640
const LANE = 170
const BX = 40
const BW = 260
const GAP = 30
const PRED_H = 112
const OUT_H = 52
const NORM_H = 44
const CARD_H = 236
const EMB_H = 54
const TOK_H = 30
const PLUS_R = 11

interface DiagramProps {
  trace: Trace
}

/** Tokens in the sentence: one data packet per token on every wire. */
const TokenCount = createContext(0)

function PartG({ part, order, children }: { part: Part; order?: number; children: ReactNode }) {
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

function Box({ x, y, w, h, part, children }: { x: number; y: number; w: number; h: number; part: Part; children?: ReactNode }) {
  const c = KIND_COLORS[part.kind]
  return (
    <>
      <rect className="box" x={x} y={y} width={w} height={h} rx={10} fill={c.bg} stroke={c.border} strokeWidth={1.5} />
      <FlashRing x={x} y={y} w={w} h={h} rx={10} />
      <text x={x + 12} y={part.sub ? y + h / 2 - 3 : y + h / 2 + 5} className="box-title" fill={c.ink}>
        {part.title}
      </text>
      {part.sub && (
        <text x={x + 12} y={y + h / 2 + 13} className="box-sub" fill={c.ink}>
          {part.sub}
        </text>
      )}
      {children}
    </>
  )
}

/** Glows when data arrives at a box: flash = computed. Invisible until a flow timeline flashes it. */
function FlashRing({ x, y, w, h, rx }: { x: number; y: number; w: number; h: number; rx: number }) {
  return <rect className="flash-ring" x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={rx + 3} />
}

function Plus({ cx, cy, flow, order }: { cx: number; cy: number; flow: string; order?: number }) {
  return (
    <g data-flow={flow} data-order={order} pointerEvents="none">
      <circle className="flash-ring" cx={cx} cy={cy} r={PLUS_R + 4} />
      <circle cx={cx} cy={cy} r={PLUS_R} fill="#fff" stroke="#6b6b78" strokeWidth={1.5} />
      <path d={`M${cx - 5} ${cy}H${cx + 5}M${cx} ${cy - 5}V${cy + 5}`} stroke="#3c3c46" strokeWidth={1.8} />
    </g>
  )
}

/** An arrow along which data flows; `off` wires (knocked out) carry no packets. */
function Wire({ d, flow, order, off }: { d: string; flow: string; order?: number; off?: boolean }) {
  const n = useContext(TokenCount)
  return (
    <>
      <path data-flow={flow} data-order={order} d={d} className="wire" markerEnd="url(#arrow)" />
      {!off && <FlowDots d={d} n={n} flow={flow} order={order} />}
    </>
  )
}

/** The thumbnail of a part's output tensor, fitted into a box height. */
function Thumb({ trace, id, x, y, maxH, flow, order }: { trace: Trace; id: string; x: number; y: number; maxH: number; flow?: string; order?: number }) {
  const e = trace.get(id)
  const rows = e.shape.length === 1 ? 1 : e.shape[0]
  const cell = Math.min(3, maxH / rows)
  return (
    <g data-flow={flow} data-order={order}>
      <HeatmapCells data={e.data} shape={e.shape} cell={cell} x={x} y={y - (rows * cell) / 2} />
    </g>
  )
}

/** The GPT architecture, drawn like a textbook diagram, with real data in every box. */
export function ArchitectureDiagram({ trace }: DiagramProps) {
  const nLayer = layerCount(trace.events.keys())
  const parts = modelParts(nLayer)
  const T = trace.tokens.length

  let y = 12
  const predY = y
  y += PRED_H + GAP
  const outY = y
  y += OUT_H + GAP
  const normY = y
  y += NORM_H + GAP
  const blockY: number[] = []
  for (let b = nLayer - 1; b >= 0; b--) {
    blockY[b] = y
    y += CARD_H + GAP
  }
  const plusY = y + PLUS_R
  y += 2 * PLUS_R + 26
  const embY = y
  y += EMB_H + GAP
  const tokY = y
  const H = tokY + TOK_H + 12

  // Lane nodes from bottom to top; each lane segment lights up with the step it leads into.
  const lane: { y: number; flow: string }[] = [{ y: plusY, flow: 'embed' }]
  blockY.forEach((by, b) => {
    lane.push({ y: by + 148, flow: `block-${b}-attn` }, { y: by + 48, flow: `block-${b}-ffn` })
  })

  const last = T - 1
  const probs = rowOf(trace.get('probs').data, trace.vocab.length, last)
  const best = topK(probs, 4)
  const baseline = useBaseline()
  const normal = baseline && rowOf(baseline.get('probs').data, trace.vocab.length, last)
  const { knockouts, toggleKnockout } = useViewStore()
  const isOff = (unit: string) => knockouts.includes(unit)

  const chips: { tok: string; i: number; x: number; w: number }[] = []
  for (const [i, tok] of trace.tokens.entries()) {
    const prev = chips[i - 1]
    chips.push({ tok, i, x: prev ? prev.x + prev.w + 6 : BX, w: tok.length * 7.4 + 14 })
  }

  return (
    <TokenCount.Provider value={T}>
    <svg className="architecture" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="GPT architecture diagram">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="#6b6b78" />
        </marker>
      </defs>

      {/* Prediction */}
      <PartG part={parts.predict} order={1}>
        <rect className="box" x={20} y={predY} width={600} height={PRED_H} rx={12} fill={KIND_COLORS.out.bg} stroke={KIND_COLORS.out.border} strokeWidth={1.5} />
        <FlashRing x={20} y={predY} w={600} h={PRED_H} rx={12} />
        <text x={36} y={predY + 24} className="box-title" fill={KIND_COLORS.out.ink}>
          Next-token prediction
        </text>
        <text x={604} y={predY + 24} className="box-sub" textAnchor="end" fill={KIND_COLORS.out.ink}>
          {normal ? 'black ticks: with nothing switched off' : `after “${trace.tokens[last]}”`}
        </text>
        <text x={604} y={predY + PRED_H - 12} className="box-sub" textAnchor="end" fill={KIND_COLORS.out.ink}>
          generate text ›
        </text>
        {best.map((v, k) => {
          const by = predY + 38 + k * 17
          const w = probs[v] * 330
          return (
            <g key={v}>
              <text x={150} y={by + 10} textAnchor="end" className="bar-label">
                {trace.vocab[v]}
              </text>
              <rect x={160} y={by} width={330} height={12} rx={3} fill="#fff" opacity={0.7} />
              <rect x={160} y={by} width={Math.max(w, 1)} height={12} rx={3} fill={k === 0 ? '#d6604d' : '#8fb0d4'} />
              {normal && <rect className="normal-tick" x={160 + normal[v] * 330 - 1} y={by - 2} width={2.5} height={16} />}
              <text x={168 + Math.max(w, 1, normal ? normal[v] * 330 : 0)} y={by + 10} className="bar-value">
                {formatPct(probs[v])}
                {normal && ` (normally ${formatPct(normal[v])})`}
              </text>
            </g>
          )
        })}
      </PartG>
      <Wire d={`M${LANE} ${outY}V${predY + PRED_H + 2}`} flow="predict" order={0} />

      {/* Output layer */}
      <PartG part={parts.output} order={1}>
        <Box x={BX} y={outY} w={BW} h={OUT_H} part={parts.output} />
      </PartG>
      <Thumb trace={trace} id="unembed" x={BX + BW + 24} y={outY + OUT_H / 2} maxH={OUT_H - 6} flow="output" order={1} />
      <text x={BX + BW + 24} y={outY - 4} className="thumb-label" data-flow="output" data-order={1}>
        logits [{T} × {trace.vocab.length}]
      </text>
      <Wire d={`M${LANE} ${normY}V${outY + OUT_H + 2}`} flow="output" order={0} />

      {/* Final norm */}
      <PartG part={parts.finalNorm} order={1}>
        <Box x={BX} y={normY} w={BW} h={NORM_H} part={parts.finalNorm} />
      </PartG>
      <Thumb trace={trace} id="final.norm" x={BX + BW + 24} y={normY + NORM_H / 2} maxH={NORM_H - 4} flow="final" order={1} />

      {/* Transformer blocks */}
      {blockY.map((by, b) => {
        const p = parts.blocks[b]
        const rows = [
          { rowY: by + 186, norm: p.normAttn, f: p.attn, fId: `block.${b}.attn.proj`, unit: `block.${b}.attn` },
          { rowY: by + 86, norm: p.normMlp, f: p.ffn, fId: `block.${b}.mlp.down`, unit: `block.${b}.mlp` },
        ]
        return (
          <g key={b}>
            <PartG part={p.card}>
              <rect className="box card" x={20} y={by} width={600} height={CARD_H} rx={16} fill={KIND_COLORS.block.bg} stroke={KIND_COLORS.block.border} strokeWidth={1.5} />
              <text x={LANE + 18} y={by + 22} className="box-title" fill={KIND_COLORS.block.ink}>
                Transformer block {b + 1}
              </text>
              <text x={604} y={by + 22} className="box-sub" textAnchor="end" fill={KIND_COLORS.block.ink}>
                open block ›
              </text>
            </PartG>
            {rows.map(({ rowY, norm, f, fId, unit }) => (
              <g key={f.id} className={isOff(unit) ? 'branch off' : 'branch'}>
                <Wire d={`M${LANE} ${rowY + 30}H210V${rowY}H226`} flow={f.flow} order={0} off={isOff(unit)} />
                <PartG part={norm} order={1}>
                  <Box x={228} y={rowY - 20} w={96} h={40} part={norm} />
                </PartG>
                <Wire d={`M324 ${rowY}H342`} flow={f.flow} order={1} off={isOff(unit)} />
                <PartG part={f} order={2}>
                  <Box x={344} y={rowY - 28} w={260} h={56} part={f}>
                    <Thumb trace={trace} id={fId} x={604 - 58} y={rowY} maxH={48} />
                  </Box>
                </PartG>
                <Wire d={`M474 ${rowY - 28}V${rowY - 38}H${LANE + PLUS_R + 2}`} flow={f.flow} order={2} off={isOff(unit)} />
                <KnockSwitch x={300} y={rowY - 38} on={!isOff(unit)} label={unitLabel(unit)} onToggle={() => toggleKnockout(unit)} />
              </g>
            ))}
          </g>
        )
      })}

      {/* Residual stream lane */}
      {lane.map((node, i) => {
        const top = i + 1 < lane.length ? lane[i + 1].y + PLUS_R + 2 : normY + NORM_H + 2
        const flow = i + 1 < lane.length ? lane[i + 1].flow : 'final'
        // The lane into a ⊕ is that sublayer's skip connection.
        const m = /^block-(\d+)-(attn|ffn)$/.exec(flow)
        const skipOff = m ? isOff(`block.${m[1]}.${m[2] === 'attn' ? 'attn' : 'mlp'}.skip`) : false
        return <Wire key={i} d={`M${LANE} ${node.y - PLUS_R}V${top}`} flow={flow} order={0} off={skipOff} />
      })}
      {lane.map((node, i) => (
        <Plus key={i} cx={LANE} cy={node.y} flow={node.flow} order={i === 0 ? 2 : 3} />
      ))}
      {/* Skip-connection switches sit on the lane, between each branch point and its ⊕ */}
      {blockY.flatMap((by, b) =>
        [
          { rowY: by + 186, unit: `block.${b}.attn.skip` },
          { rowY: by + 86, unit: `block.${b}.mlp.skip` },
        ].map(({ rowY, unit }) => (
          <g key={unit}>
            {isOff(unit) && (
              <path className="skip-cut" stroke={KIND_COLORS.block.bg} d={`M${LANE} ${rowY + 26}V${rowY - 38 + PLUS_R + 4}`} />
            )}
            <text x={LANE - 20} y={rowY} className="switch-label" textAnchor="end">
              skip
            </text>
            <KnockSwitch x={LANE} y={rowY - 4} on={!isOff(unit)} label={unitLabel(unit)} onToggle={() => toggleKnockout(unit)} />
          </g>
        )),
      )}
      <PartG part={parts.embSum}>
        <circle cx={LANE} cy={plusY} r={PLUS_R + 4} fill="transparent" />
      </PartG>
      <text x={LANE - 18} y={blockY[0] + CARD_H + 18} className="lane-label" textAnchor="end" data-flow="embed" data-order={2}>
        residual stream
      </text>

      {/* Embeddings */}
      <Wire d={`M${LANE} ${embY}V${plusY + PLUS_R + 2}`} flow="embed" order={1} />
      <PartG part={parts.tokEmb} order={0}>
        <Box x={BX} y={embY} w={BW} h={EMB_H} part={parts.tokEmb}>
          <Thumb trace={trace} id="embed.tok" x={BX + BW - 58} y={embY + EMB_H / 2} maxH={EMB_H - 8} />
        </Box>
      </PartG>
      <Wire d={`M480 ${embY}V${plusY}H${LANE + PLUS_R + 2}`} flow="embed" order={1} />
      <PartG part={parts.posEmb} order={0}>
        <Box x={360} y={embY} w={244} h={EMB_H} part={parts.posEmb}>
          <Thumb trace={trace} id="embed.pos" x={604 - 58} y={embY + EMB_H / 2} maxH={EMB_H - 8} />
        </Box>
      </PartG>

      {/* Input tokens */}
      <Wire d={`M${LANE} ${tokY}V${embY + EMB_H + 2}`} flow="input" order={1} />
      <PartG part={parts.tokens} order={0}>
        {chips.map(({ tok, i, x, w }) => (
          <g key={i}>
            <rect x={x} y={tokY} width={w} height={TOK_H - 6} rx={5} fill={tokenColor(i, 'tint')} stroke={tokenColor(i)} />
            <text x={x + w / 2} y={tokY + 16} textAnchor="middle" className="chip-text" fill={tokenColor(i)}>
              {tok}
            </text>
          </g>
        ))}
      </PartG>
    </svg>
    </TokenCount.Provider>
  )
}
