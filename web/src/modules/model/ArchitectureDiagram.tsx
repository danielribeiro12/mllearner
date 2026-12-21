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
 * lane at y = LANE. Each sublayer branches up off the lane and returns into a ⊕.
 */
const LANE = 214
const PLUS_R = 11
const BRANCH = 200 // from a branch point on the lane to its ⊕
const F_W = 174 // attention / feed-forward box
const F_H = 76
const LN_W = 110
const LN_H = 30
const CHIP_H = 20
const EMB_W = 172
const EMB_H = 70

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
      <text x={x + 12} y={h >= 60 ? y + 21 : part.sub ? y + h / 2 - 3 : y + h / 2 + 5} className="box-title" fill={c.ink}>
        {part.title}
      </text>
      {part.sub && (
        <text x={x + 12} y={h >= 60 ? y + 37 : y + h / 2 + 13} className="box-sub" fill={c.ink}>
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
function Thumb({ trace, id, x, y, maxH, maxW = 140, flow, order }: { trace: Trace; id: string; x: number; y: number; maxH: number; maxW?: number; flow?: string; order?: number }) {
  const e = trace.get(id)
  const rows = e.shape.length === 1 ? 1 : e.shape[0]
  const cols = e.shape[e.shape.length - 1]
  const cell = Math.min(3, maxH / rows, maxW / cols)
  return (
    <g data-flow={flow} data-order={order}>
      <HeatmapCells data={e.data} shape={e.shape} cell={cell} x={x} y={y} />
    </g>
  )
}

/** The GPT architecture, drawn like a textbook diagram, with real data in every box. Data flows left to right. */
export function ArchitectureDiagram({ trace }: DiagramProps) {
  const nLayer = layerCount(trace.events.keys())
  const parts = modelParts(nLayer)
  const T = trace.tokens.length
  const baseline = useBaseline()
  const { knockouts, toggleKnockout } = useViewStore()
  const isOff = (unit: string) => knockouts.includes(unit)

  // Input tokens: a column of chips, centered on the lane.
  const chipW = Math.max(...trace.tokens.map((tok) => tok.length * 7.4 + 14))
  const chipsTop = LANE - (T * (CHIP_H + 4) - 4) / 2
  const tokX = 16
  // Embeddings
  const embX = tokX + chipW + 30
  const embPlus = embX + EMB_W + 34
  // Blocks: each holds two branches, attention then feed-forward.
  const cardW = 18 + BRANCH + 24 + BRANCH + 20
  const blocks = parts.blocks.map((p, b) => {
    const cardX = embPlus + 28 + b * (cardW + 24)
    const attnX = cardX + 18
    const ffnX = attnX + BRANCH + 24
    return {
      p,
      b,
      cardX,
      branches: [
        { x0: attnX, norm: p.normAttn, f: p.attn, fId: `block.${b}.attn.proj`, unit: `block.${b}.attn` },
        { x0: ffnX, norm: p.normMlp, f: p.ffn, fId: `block.${b}.mlp.down`, unit: `block.${b}.mlp` },
      ],
    }
  })
  // Output side: final norm and output layer on the lane, the prediction above them.
  const normX = embPlus + 28 + nLayer * (cardW + 24) + 4
  const NORM_W = 130
  const outX = normX + NORM_W + 30
  const OUT_W = 150
  const predX = normX
  const predW = outX + OUT_W - normX
  const predY = LANE - 200
  const predH = 150
  const W = outX + OUT_W + 16
  const H = Math.max(LANE + EMB_H / 2 + 20 + EMB_H + 12, chipsTop + T * (CHIP_H + 4) + 12)

  // Lane nodes, left to right; each lane segment lights up with the step it leads into.
  const lane: { x: number; flow: string }[] = [{ x: embPlus, flow: 'embed' }]
  for (const { branches, b } of blocks) {
    lane.push({ x: branches[0].x0 + BRANCH, flow: `block-${b}-attn` }, { x: branches[1].x0 + BRANCH, flow: `block-${b}-ffn` })
  }

  const last = T - 1
  const probs = rowOf(trace.get('probs').data, trace.vocab.length, last)
  const best = topK(probs, 4)
  const normal = baseline && rowOf(baseline.get('probs').data, trace.vocab.length, last)
  const BAR = 120

  return (
    <TokenCount.Provider value={T}>
    <svg className="architecture" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="GPT architecture diagram">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="#6b6b78" />
        </marker>
      </defs>

      {/* Input tokens */}
      <PartG part={parts.tokens} order={0}>
        {trace.tokens.map((tok, i) => {
          const y = chipsTop + i * (CHIP_H + 4)
          return (
            <g key={i}>
              <rect x={tokX} y={y} width={chipW} height={CHIP_H} rx={5} fill={tokenColor(i, 'tint')} stroke={tokenColor(i)} />
              <text x={tokX + chipW / 2} y={y + 14} textAnchor="middle" className="chip-text" fill={tokenColor(i)}>
                {tok}
              </text>
            </g>
          )
        })}
      </PartG>
      <Wire d={`M${tokX + chipW + 4} ${LANE}H${embX - 2}`} flow="input" order={1} />

      {/* Embeddings: the token's row, plus its position's row from below */}
      <PartG part={parts.tokEmb} order={0}>
        <Box x={embX} y={LANE - EMB_H / 2} w={EMB_W} h={EMB_H} part={parts.tokEmb}>
          <Thumb trace={trace} id="embed.tok" x={embX + 12} y={LANE - EMB_H / 2 + 44} maxH={20} />
        </Box>
      </PartG>
      <PartG part={parts.posEmb} order={0}>
        <Box x={embX} y={LANE + EMB_H / 2 + 20} w={EMB_W} h={EMB_H} part={parts.posEmb}>
          <Thumb trace={trace} id="embed.pos" x={embX + 12} y={LANE + EMB_H / 2 + 64} maxH={20} />
        </Box>
      </PartG>
      <Wire d={`M${embX + EMB_W} ${LANE}H${embPlus - PLUS_R - 2}`} flow="embed" order={1} />
      <Wire d={`M${embX + EMB_W} ${LANE + EMB_H + 20}H${embPlus}V${LANE + PLUS_R + 2}`} flow="embed" order={1} />

      {/* Transformer blocks */}
      {blocks.map(({ p, b, cardX, branches }) => (
        <g key={b}>
          <PartG part={p.card}>
            <rect className="box card" x={cardX} y={LANE - 200} width={cardW} height={244} rx={16} fill={KIND_COLORS.block.bg} stroke={KIND_COLORS.block.border} strokeWidth={1.5} />
            <text x={cardX + 16} y={LANE - 178} className="box-title" fill={KIND_COLORS.block.ink}>
              Transformer block {b + 1}
            </text>
            <text x={cardX + cardW - 16} y={LANE - 178} className="box-sub" textAnchor="end" fill={KIND_COLORS.block.ink}>
              open block ›
            </text>
          </PartG>
          {branches.map(({ x0, norm, f, fId, unit }) => {
            const off = isOff(unit)
            const lnX = x0 + 14
            const fY = LANE - 170
            const plusX = x0 + BRANCH
            return (
              <g key={f.id} className={off ? 'branch off' : 'branch'}>
                <Wire d={`M${x0} ${LANE}V${LANE - 57}H${lnX - 2}`} flow={f.flow} order={0} off={off} />
                <PartG part={norm} order={1}>
                  <Box x={lnX} y={LANE - 72} w={LN_W} h={LN_H} part={norm} />
                </PartG>
                <Wire d={`M${lnX + LN_W / 2} ${LANE - 72}V${fY + F_H + 2}`} flow={f.flow} order={1} off={off} />
                <PartG part={f} order={2}>
                  <Box x={lnX} y={fY} w={F_W} h={F_H} part={f}>
                    <Thumb trace={trace} id={fId} x={lnX + 12} y={fY + 46} maxH={22} />
                  </Box>
                </PartG>
                <Wire d={`M${lnX + F_W} ${fY + F_H / 2}H${plusX}V${LANE - PLUS_R - 2}`} flow={f.flow} order={2} off={off} />
                <KnockSwitch x={plusX} y={LANE - 58} on={!off} label={unitLabel(unit)} onToggle={() => toggleKnockout(unit)} />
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
        branches.map(({ x0, unit: branch }) => {
          const unit = `${branch}.skip`
          const sx = x0 + BRANCH / 2 + 20
          return (
            <g key={unit}>
              {isOff(unit) && <path className="skip-cut" stroke={KIND_COLORS.block.bg} d={`M${x0 + 8} ${LANE}H${x0 + BRANCH - PLUS_R - 6}`} />}
              <KnockSwitch x={sx} y={LANE} on={!isOff(unit)} label={unitLabel(unit)} onToggle={() => toggleKnockout(unit)} />
              <text x={sx} y={LANE + 24} className="switch-label" textAnchor="middle">
                skip
              </text>
            </g>
          )
        }),
      )}
      <PartG part={parts.embSum}>
        <circle cx={embPlus} cy={LANE} r={PLUS_R + 4} fill="transparent" />
      </PartG>
      <text x={embPlus + 16} y={LANE + 40} className="lane-label" data-flow="embed" data-order={2}>
        residual stream →
      </text>

      {/* Final norm and output layer, on the lane */}
      <PartG part={parts.finalNorm} order={1}>
        <Box x={normX} y={LANE - 22} w={NORM_W} h={44} part={parts.finalNorm} />
      </PartG>
      <Thumb trace={trace} id="final.norm" x={normX} y={LANE + 32} maxH={30} flow="final" order={1} />
      <Wire d={`M${normX + NORM_W} ${LANE}H${outX - 2}`} flow="output" order={0} />
      <PartG part={parts.output} order={1}>
        <Box x={outX} y={LANE - 26} w={OUT_W} h={52} part={parts.output} />
      </PartG>
      <text x={outX} y={LANE + 44} className="thumb-label" data-flow="output" data-order={1}>
        logits [{T} × {trace.vocab.length}]
      </text>
      <Thumb trace={trace} id="unembed" x={outX} y={LANE + 50} maxH={30} maxW={OUT_W} flow="output" order={1} />
      <Wire d={`M${outX + OUT_W / 2} ${LANE - 26}V${predY + predH + 2}`} flow="predict" order={0} />

      {/* Prediction */}
      <PartG part={parts.predict} order={1}>
        <rect className="box" x={predX} y={predY} width={predW} height={predH} rx={12} fill={KIND_COLORS.out.bg} stroke={KIND_COLORS.out.border} strokeWidth={1.5} />
        <FlashRing x={predX} y={predY} w={predW} h={predH} rx={12} />
        <text x={predX + 14} y={predY + 22} className="box-title" fill={KIND_COLORS.out.ink}>
          Next-token prediction
        </text>
        <text x={predX + 14} y={predY + 38} className="box-sub" fill={KIND_COLORS.out.ink}>
          {normal ? 'black ticks: with nothing switched off' : `after “${trace.tokens[last]}”`}
        </text>
        {best.map((v, k) => {
          const by = predY + 50 + k * 18
          const w = probs[v] * BAR
          const barX = predX + 72
          return (
            <g key={v}>
              <text x={barX - 8} y={by + 10} textAnchor="end" className="bar-label">
                {trace.vocab[v]}
              </text>
              <rect x={barX} y={by} width={BAR} height={12} rx={3} fill="#fff" opacity={0.7} />
              <rect x={barX} y={by} width={Math.max(w, 1)} height={12} rx={3} fill={k === 0 ? '#d6604d' : '#8fb0d4'} />
              {normal && <rect className="normal-tick" x={barX + normal[v] * BAR - 1} y={by - 2} width={2.5} height={16} />}
              <text x={barX + BAR + 6} y={by + 10} className="bar-value">
                {formatPct(probs[v])}
                {normal && ` (was ${formatPct(normal[v])})`}
              </text>
            </g>
          )
        })}
        <text x={predX + predW - 12} y={predY + predH - 10} className="box-sub" textAnchor="end" fill={KIND_COLORS.out.ink}>
          generate text ›
        </text>
      </PartG>
    </svg>
    </TokenCount.Provider>
  )
}
