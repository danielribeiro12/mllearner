import { MiniArcs } from '../../components/AttentionArcs'
import { tokenColor } from '../../components/colors'
import { KnockSwitch } from '../../components/KnockSwitch'
import { unitLabel } from '../../components/knockouts'
import type { Trace } from '../../engine'
import { useViewStore } from '../../store/viewStore'
import { useSelectedToken } from '../shared/useSelectedToken'
import { ArrowMarker, Box, PartG, Plus, Prediction, Thumb, Wire } from './diagramParts'
import { PLUS_R, TokenCount } from './diagramShared'
import { layerCount, modelParts } from './parts'

/**
 * Geometry: data flows left to right along the residual stream, a horizontal
 * lane at y = LANE. Attention branches up off the lane and the feed-forward
 * network branches down; each returns into a ⊕ on the lane.
 */
const LANE = 330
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

/**
 * The GPT architecture, drawn like a textbook diagram, with real data in every
 * box. Data flows left to right; attention branches up, feed-forward down.
 */
export function ArchitectureDiagram({ trace }: DiagramProps) {
  const nLayer = layerCount(trace.events.keys())
  const parts = modelParts(nLayer)
  const T = trace.tokens.length
  const { knockouts, toggleKnockout } = useViewStore()
  const selected = useSelectedToken(trace)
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

  return (
    <TokenCount.Provider value={T}>
    <svg className="architecture" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="GPT architecture diagram">
      <ArrowMarker />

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
                    {f.kind === 'attn' ? (
                      <MiniArcs trace={trace} scope={unit} selected={selected} x={lnX + 22} y={fY + 46} w={F_W - 44} h={66} />
                    ) : (
                      <Thumb trace={trace} id={fId} x={lnX + 25} y={fY + 52} maxH={56} maxW={F_W - 40} />
                    )}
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

      <Prediction part={parts.predict} trace={trace} x={predX} y={predY} w={predW} h={predH} order={1} />
    </svg>
    </TokenCount.Provider>
  )
}
