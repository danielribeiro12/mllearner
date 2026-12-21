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

/**
 * Geometry: data flows left to right along the residual stream, a horizontal
 * lane at y = LANE. Attention branches up off the lane and the feed-forward
 * network branches down; each returns into a ⊕ on the lane.
 */
const LANE = 330
const PLUS_R = 10
const BRANCH = 204 // from a branch point on the lane to its ⊕
const F_W = 178 // attention / feed-forward box
const F_H = 120
const F_GAP = 112 // from the lane to the near edge of an attention / feed-forward box
const LN_W = 112
const LN_H = 30
const LN_MID = 62 // from the lane to a LayerNorm box's center
const CARD = 272 // from the lane to a block card's edge
const CHIP_H = 22
const EMB_W = 178
const EMB_H = 96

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
function FlashRing({ x, y, w, h, rx }: { x: number; y: number; w: number; h: number; rx: number }) {
  return <rect className="flash-ring" x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={rx + 3} />
}

function Plus({ cx, cy, flow, order }: { cx: number; cy: number; flow: string; order?: number }) {
  return (
    <g data-flow={flow} data-order={order} pointerEvents="none">
      <circle className="flash-ring" cx={cx} cy={cy} r={PLUS_R + 4} />
      <circle cx={cx} cy={cy} r={PLUS_R} fill="#fff" stroke="#a8a29e" strokeWidth={1} />
      <path d={`M${cx - 4.5} ${cy}H${cx + 4.5}M${cx} ${cy - 4.5}V${cy + 4.5}`} stroke="#44403c" strokeWidth={1.4} />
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
function Thumb({ trace, id, x, y, maxH, maxW = 150, flow, order }: { trace: Trace; id: string; x: number; y: number; maxH: number; maxW?: number; flow?: string; order?: number }) {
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

/**
 * The GPT architecture, drawn like a textbook diagram, with real data in every
 * box. Data flows left to right; attention branches up, feed-forward down.
 */
export function ArchitectureDiagram({ trace }: DiagramProps) {
  const nLayer = layerCount(trace.events.keys())
  const parts = modelParts(nLayer)
  const T = trace.tokens.length
  const baseline = useBaseline()
  const { knockouts, toggleKnockout } = useViewStore()
  const isOff = (unit: string) => knockouts.includes(unit)

  // Input tokens: a column of chips, centered on the lane.
  const chipW = Math.max(...trace.tokens.map((tok) => tok.length * 7.2 + 16))
  const chipsTop = LANE - (T * (CHIP_H + 4) - 4) / 2
  const tokX = 20
  // Embeddings
  const embX = tokX + chipW + 34
  const embPlus = embX + EMB_W + 36
  // Blocks: each holds two branches, attention (up) then feed-forward (down).
  const cardW = 20 + BRANCH + 26 + BRANCH + 22
  const blocks = parts.blocks.map((p, b) => {
    const cardX = embPlus + 30 + b * (cardW + 26)
    const attnX = cardX + 20
    const ffnX = attnX + BRANCH + 26
    return {
      p,
      b,
      cardX,
      branches: [
        { x0: attnX, dir: -1, norm: p.normAttn, f: p.attn, fId: `block.${b}.attn.proj`, unit: `block.${b}.attn` },
        { x0: ffnX, dir: 1, norm: p.normMlp, f: p.ffn, fId: `block.${b}.mlp.down`, unit: `block.${b}.mlp` },
      ],
    }
  })
  // Output side: final norm and output layer on the lane, the prediction above them.
  const NORM_W = 140
  const OUT_W = 156
  const normX = embPlus + 30 + nLayer * (cardW + 26) + 6
  const outX = normX + NORM_W + 30
  const predX = normX
  const predW = outX + OUT_W - normX
  const predY = LANE - CARD
  const predH = CARD - 74
  const W = outX + OUT_W + 20
  const H = Math.max(LANE + CARD + 20, chipsTop + T * (CHIP_H + 4) + 16)

  // Lane nodes, left to right; each lane segment lights up with the step it leads into.
  const lane: { x: number; flow: string }[] = [{ x: embPlus, flow: 'embed' }]
  for (const { branches, b } of blocks) {
    lane.push({ x: branches[0].x0 + BRANCH, flow: `block-${b}-attn` }, { x: branches[1].x0 + BRANCH, flow: `block-${b}-ffn` })
  }

  const last = T - 1
  const probs = rowOf(trace.get('probs').data, trace.vocab.length, last)
  const best = topK(probs, 5)
  const normal = baseline && rowOf(baseline.get('probs').data, trace.vocab.length, last)
  const BAR = 150

  return (
    <TokenCount.Provider value={T}>
    <svg className="architecture" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="GPT architecture diagram">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="#a8a29e" />
        </marker>
      </defs>

      {/* Input tokens */}
      <PartG part={parts.tokens} order={0}>
        {trace.tokens.map((tok, i) => {
          const y = chipsTop + i * (CHIP_H + 4)
          return (
            <g key={i}>
              <rect x={tokX} y={y} width={chipW} height={CHIP_H} rx={5} fill={tokenColor(i, 'tint')} stroke={tokenColor(i)} strokeOpacity={0.45} />
              <text x={tokX + chipW / 2} y={y + 15} textAnchor="middle" className="chip-text" fill={tokenColor(i)}>
                {tok}
              </text>
            </g>
          )
        })}
      </PartG>
      <Wire d={`M${tokX + chipW + 6} ${LANE}H${embX - 2}`} flow="input" order={1} />

      {/* Embeddings: the token's row, plus its position's row from below */}
      <PartG part={parts.tokEmb} order={0}>
        <Box x={embX} y={LANE - EMB_H / 2} w={EMB_W} h={EMB_H} part={parts.tokEmb}>
          <Thumb trace={trace} id="embed.tok" x={embX + 25} y={LANE - EMB_H / 2 + 50} maxH={36} maxW={EMB_W - 40} />
        </Box>
      </PartG>
      <PartG part={parts.posEmb} order={0}>
        <Box x={embX} y={LANE + EMB_H / 2 + 26} w={EMB_W} h={EMB_H} part={parts.posEmb}>
          <Thumb trace={trace} id="embed.pos" x={embX + 25} y={LANE + EMB_H / 2 + 76} maxH={36} maxW={EMB_W - 40} />
        </Box>
      </PartG>
      <Wire d={`M${embX + EMB_W} ${LANE}H${embPlus - PLUS_R - 2}`} flow="embed" order={1} />
      <Wire d={`M${embX + EMB_W} ${LANE + EMB_H + 26}H${embPlus}V${LANE + PLUS_R + 2}`} flow="embed" order={1} />

      {/* Transformer blocks */}
      {blocks.map(({ p, b, cardX, branches }) => (
        <g key={b}>
          <PartG part={p.card}>
            <rect className="box card" x={cardX} y={LANE - CARD} width={cardW} height={2 * CARD} rx={14} />
            <text x={cardX + 18} y={LANE - CARD + 24} className="card-title">
              Transformer block {b + 1}
            </text>
            <text x={cardX + cardW - 18} y={LANE - CARD + 24} className="card-link" textAnchor="end">
              Open ›
            </text>
          </PartG>
          {branches.map(({ x0, dir, norm, f, fId, unit }) => {
            const off = isOff(unit)
            const lnX = x0 + 14
            const lnY = LANE + dir * LN_MID - LN_H / 2
            const fY = dir < 0 ? LANE - F_GAP - F_H : LANE + F_GAP
            const fNear = dir < 0 ? fY + F_H : fY
            const lnFar = dir < 0 ? lnY : lnY + LN_H
            const plusX = x0 + BRANCH
            return (
              <g key={f.id} className={off ? 'branch off' : 'branch'}>
                <Wire d={`M${x0} ${LANE}V${lnY + LN_H / 2}H${lnX - 2}`} flow={f.flow} order={0} off={off} />
                <PartG part={norm} order={1}>
                  <Box x={lnX} y={lnY} w={LN_W} h={LN_H} part={norm} />
                </PartG>
                <Wire d={`M${lnX + LN_W / 2} ${lnFar}V${fNear - dir * 2}`} flow={f.flow} order={1} off={off} />
                <PartG part={f} order={2}>
                  <Box x={lnX} y={fY} w={F_W} h={F_H} part={f}>
                    <Thumb trace={trace} id={fId} x={lnX + 25} y={fY + 52} maxH={56} maxW={F_W - 40} />
                  </Box>
                </PartG>
                <Wire d={`M${lnX + F_W} ${fY + F_H / 2}H${plusX}V${LANE - dir * (PLUS_R + 2)}`} flow={f.flow} order={2} off={off} />
                <KnockSwitch x={plusX} y={LANE + dir * LN_MID} on={!off} label={unitLabel(unit)} onToggle={() => toggleKnockout(unit)} />
              </g>
            )
          })}
        </g>
      ))}

      {/* Residual stream lane */}
      {lane.map((node, i) => {
        const end = i + 1 < lane.length ? lane[i + 1].x - PLUS_R - 2 : normX - 2
        const flow = i + 1 < lane.length ? lane[i + 1].flow : 'final'
        // The lane into a ⊕ is that sublayer's skip connection.
        const m = /^block-(\d+)-(attn|ffn)$/.exec(flow)
        const skipOff = m ? isOff(`block.${m[1]}.${m[2] === 'attn' ? 'attn' : 'mlp'}.skip`) : false
        return <Wire key={i} d={`M${node.x + PLUS_R} ${LANE}H${end}`} flow={flow} order={0} off={skipOff} />
      })}
      {lane.map((node, i) => (
        <Plus key={i} cx={node.x} cy={LANE} flow={node.flow} order={i === 0 ? 2 : 3} />
      ))}
      {/* Skip-connection switches sit on the lane, between each branch point and its ⊕ */}
      {blocks.flatMap(({ branches }) =>
        branches.map(({ x0, dir, unit: branch }) => {
          const unit = `${branch}.skip`
          const sx = x0 + BRANCH / 2 + 38
          return (
            <g key={unit}>
              {isOff(unit) && <path className="skip-cut" d={`M${x0 + 8} ${LANE}H${x0 + BRANCH - PLUS_R - 6}`} />}
              <KnockSwitch x={sx} y={LANE} on={!isOff(unit)} label={unitLabel(unit)} onToggle={() => toggleKnockout(unit)} />
              <text x={sx} y={LANE - dir * 22 + (dir < 0 ? 4 : 0)} className="switch-label" textAnchor="middle">
                skip
              </text>
            </g>
          )
        }),
      )}
      <PartG part={parts.embSum}>
        <circle cx={embPlus} cy={LANE} r={PLUS_R + 4} fill="transparent" />
      </PartG>
      <text x={embPlus - 4} y={LANE - 18} className="lane-label" textAnchor="middle" data-flow="embed" data-order={2}>
        residual stream
      </text>

      {/* Final norm and output layer, on the lane */}
      <PartG part={parts.finalNorm} order={1}>
        <Box x={normX} y={LANE - 22} w={NORM_W} h={44} part={parts.finalNorm} />
      </PartG>
      <Thumb trace={trace} id="final.norm" x={normX} y={LANE + 40} maxH={48} maxW={NORM_W} flow="final" order={1} />
      <Wire d={`M${normX + NORM_W} ${LANE}H${outX - 2}`} flow="output" order={0} />
      <PartG part={parts.output} order={1}>
        <Box x={outX} y={LANE - 28} w={OUT_W} h={56} part={parts.output} />
      </PartG>
      <text x={outX} y={LANE + 54} className="thumb-label" data-flow="output" data-order={1}>
        logits [{T} × {trace.vocab.length}]
      </text>
      <Thumb trace={trace} id="unembed" x={outX} y={LANE + 62} maxH={48} maxW={OUT_W} flow="output" order={1} />
      <Wire d={`M${outX + OUT_W / 2} ${LANE - 28}V${predY + predH + 2}`} flow="predict" order={0} />

      {/* Prediction */}
      <PartG part={parts.predict} order={1}>
        <rect className="box" x={predX} y={predY} width={predW} height={predH} rx={10} fill="#fff" stroke={KIND_COLORS.out.border} strokeWidth={1} />
        <FlashRing x={predX} y={predY} w={predW} h={predH} rx={10} />
        <rect x={predX + 14} y={predY + 16} width={7} height={7} rx={1.5} fill={KIND_COLORS.out.ink} />
        <text x={predX + 27} y={predY + 24} className="box-title">
          Next-token prediction
        </text>
        <text x={predX + 27} y={predY + 41} className="box-sub">
          {normal ? 'ticks: with nothing switched off' : `after “${trace.tokens[last]}”`}
        </text>
        {best.map((v, k) => {
          const by = predY + 60 + k * 21
          const w = probs[v] * BAR
          const barX = predX + 84
          return (
            <g key={v}>
              <text x={barX - 10} y={by + 10} textAnchor="end" className="bar-label">
                {trace.vocab[v]}
              </text>
              <rect x={barX} y={by} width={BAR} height={12} rx={2} fill="#f1f0ee" />
              <rect x={barX} y={by} width={Math.max(w, 1.5)} height={12} rx={2} fill={k === 0 ? '#c2410c' : '#a8a29e'} />
              {normal && <rect className="normal-tick" x={barX + normal[v] * BAR - 1} y={by - 2} width={2} height={16} />}
              <text x={barX + BAR + 8} y={by + 10} className="bar-value">
                {formatPct(probs[v])}
                {normal && ` (was ${formatPct(normal[v])})`}
              </text>
            </g>
          )
        })}
        <text x={predX + predW - 14} y={predY + predH - 12} className="card-link" textAnchor="end">
          Generate text ›
        </text>
      </PartG>
    </svg>
    </TokenCount.Provider>
  )
}
