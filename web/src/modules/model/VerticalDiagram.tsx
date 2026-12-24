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
 * Geometry: the residual stream runs down a lane on the left. Each sublayer
 * branches off to the right, passes its LayerNorm and its box, and returns to
 * the lane at a ⊕. The width is about a phone's, so text is drawn near full size.
 */
const W = 360
const M = 12 // outer margin
const LANE = 38
const CHIP_H = 24
const EMB_W = 152
const POS_W = 176
const EMB_H = 92
const LN_X = 76
const LN_W = 112
const LN_H = 30
const F_W = 254
const F_H = 88
const SUB_H = 196 // one sublayer, from its branch point to the next one's
const F_DY = 38 // from a branch point to the top of the sublayer's box
const PLUS_DY = 162 // from a branch point to its ⊕
const CARD_HEAD = 58 // from a block card's top to its first branch point

/** Token chips wrap like words on a page. */
function layoutChips(tokens: readonly string[]) {
  let x = M
  let y = M
  const chips: { tok: string; w: number; x: number; y: number }[] = []
  for (const tok of tokens) {
    const w = tok.length * 7.2 + 16
    if (x + w > W - M) {
      x = M
      y += CHIP_H + 6
    }
    chips.push({ tok, w, x, y })
    x += w + 5
  }
  return chips
}

/** The same model as ArchitectureDiagram, drawn top to bottom for phones. */
export function VerticalDiagram({ trace }: { trace: Trace }) {
  const nLayer = layerCount(trace.events.keys())
  const parts = modelParts(nLayer)
  const { knockouts, toggleKnockout } = useViewStore()
  const selected = useSelectedToken(trace)
  const isOff = (unit: string) => knockouts.includes(unit)

  const chips = layoutChips(trace.tokens)
  const chipsEnd = chips[chips.length - 1].y + CHIP_H
  const embY = chipsEnd + 30
  const posX = W - M - POS_W
  const embPlus = embY + EMB_H + 36
  const cardH = CARD_HEAD + 2 * SUB_H - 14
  const blocks = parts.blocks.map((p, b) => {
    const cardY = embPlus + 28 + b * (cardH + 20)
    const y0 = cardY + CARD_HEAD
    return {
      p,
      b,
      cardY,
      subs: [
        { y: y0, norm: p.normAttn, f: p.attn, fId: `block.${b}.attn.proj`, unit: `block.${b}.attn` },
        { y: y0 + SUB_H, norm: p.normMlp, f: p.ffn, fId: `block.${b}.mlp.down`, unit: `block.${b}.mlp` },
      ],
    }
  })
  const normY = embPlus + 28 + nLayer * (cardH + 20) + 14
  const outY = normY + 44 + 30
  const predY = outY + 56 + 30
  const PRED_H = 198
  const H = predY + PRED_H + M

  // Lane nodes, top to bottom; each segment lights up with the step it leads into.
  const lane = [
    { y: embPlus, flow: 'embed', unit: '' },
    ...blocks.flatMap(({ subs }) => subs.map((s) => ({ y: s.y + PLUS_DY, flow: s.f.flow, unit: `${s.unit}.skip` }))),
  ]

  return (
    <TokenCount.Provider value={trace.tokens.length}>
      <svg className="architecture vertical" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="GPT architecture diagram">
        <ArrowMarker />

        <PartG part={parts.tokens} order={0}>
          {chips.map(({ tok, w, x, y }, i) => (
            <g key={i}>
              <rect x={x} y={y} width={w} height={CHIP_H} rx={5} fill={tokenColor(i, 'tint')} stroke={tokenColor(i)} strokeOpacity={0.45} />
              <text x={x + w / 2} y={y + 16} textAnchor="middle" className="chip-text" fill={tokenColor(i)}>
                {tok}
              </text>
            </g>
          ))}
        </PartG>
        <Wire d={`M${LANE} ${chipsEnd + 4}V${embY - 2}`} flow="input" order={1} />

        <PartG part={parts.tokEmb} order={0}>
          <Box x={M} y={embY} w={EMB_W} h={EMB_H} part={parts.tokEmb}>
            <Thumb trace={trace} id="embed.tok" x={M + 25} y={embY + 48} maxH={36} maxW={EMB_W - 40} />
          </Box>
        </PartG>
        <PartG part={parts.posEmb} order={0}>
          <Box x={posX} y={embY} w={POS_W} h={EMB_H} part={parts.posEmb}>
            <Thumb trace={trace} id="embed.pos" x={posX + 25} y={embY + 48} maxH={36} maxW={EMB_W - 40} />
          </Box>
        </PartG>
        <Wire d={`M${LANE} ${embY + EMB_H}V${embPlus - PLUS_R - 2}`} flow="embed" order={1} />
        <Wire d={`M${posX + POS_W / 2} ${embY + EMB_H}V${embPlus}H${LANE + PLUS_R + 2}`} flow="embed" order={1} />

        {blocks.map(({ p, b, cardY, subs }) => (
          <g key={b}>
            <PartG part={p.card}>
              <rect className="box card" x={M} y={cardY} width={W - 2 * M} height={cardH} rx={14} />
              <text x={W - M - 86} y={cardY + 24} className="card-title" textAnchor="end">
                Transformer block {b + 1}
              </text>
              <text x={W - M - 16} y={cardY + 24} className="card-link" textAnchor="end">
                Open ›
              </text>
            </PartG>
            {subs.map(({ y, norm, f, fId, unit }) => {
              const off = isOff(unit)
              const fY = y + F_DY
              const plusY = y + PLUS_DY
              return (
                <g key={f.id} className={off ? 'branch off' : 'branch'}>
                  <Wire d={`M${LANE} ${y}H${LN_X - 2}`} flow={f.flow} order={0} off={off} />
                  <PartG part={norm} order={1}>
                    <Box x={LN_X} y={y - LN_H / 2} w={LN_W} h={LN_H} part={norm} />
                  </PartG>
                  <Wire d={`M${LN_X + LN_W / 2} ${y + LN_H / 2}V${fY - 2}`} flow={f.flow} order={1} off={off} />
                  <PartG part={f} order={2}>
                    <Box x={LN_X} y={fY} w={F_W} h={F_H} part={f}>
                      {f.kind === 'attn' ? (
                        <MiniArcs trace={trace} scope={unit} selected={selected} x={LN_X + 22} y={fY + 40} w={F_W - 44} h={46} />
                      ) : (
                        <Thumb trace={trace} id={fId} x={LN_X + 25} y={fY + 46} maxH={34} maxW={F_W - 40} />
                      )}
                    </Box>
                  </PartG>
                  <Wire d={`M${LN_X + LN_W / 2} ${fY + F_H}V${plusY}H${LANE + PLUS_R + 2}`} flow={f.flow} order={2} off={off} />
                  <KnockSwitch large x={LN_X + LN_W / 2 + 36} y={plusY - 6} on={!off} label={unitLabel(unit)} onToggle={() => toggleKnockout(unit)} />
                  <text x={LN_X + LN_W / 2 + 62} y={plusY - 2} className="switch-label">
                    {f.kind === 'attn' ? 'attention' : 'feed-forward'} {off ? 'off' : 'on'}
                  </text>
                </g>
              )
            })}
          </g>
        ))}

        {/* The residual stream. The lane into a ⊕ is that sublayer's skip connection. */}
        {lane.map((node, i) => {
          const next = lane.at(i + 1)
          return (
            <Wire
              key={node.y}
              d={`M${LANE} ${node.y + PLUS_R}V${next ? next.y - PLUS_R - 2 : normY - 2}`}
              flow={next?.flow ?? 'final'}
              order={0}
              off={next && isOff(next.unit)}
            />
          )
        })}
        {lane.map((node, i) => (
          <Plus key={node.y} cx={LANE} cy={node.y} flow={node.flow} order={i === 0 ? 2 : 3} />
        ))}
        {blocks.flatMap(({ subs }) =>
          subs.map(({ y, unit: branch }) => {
            const unit = `${branch}.skip`
            const sy = y + F_DY + F_H / 2
            return (
              <g key={unit}>
                {isOff(unit) && <path className="skip-cut" d={`M${LANE} ${y + 8}V${y + PLUS_DY - PLUS_R - 6}`} />}
                <KnockSwitch large x={LANE} y={sy} on={!isOff(unit)} label={unitLabel(unit)} onToggle={() => toggleKnockout(unit)} />
                <text x={LANE + 6} y={sy + 26} className="switch-label">
                  skip
                </text>
              </g>
            )
          }),
        )}
        <PartG part={parts.embSum}>
          <circle cx={LANE} cy={embPlus} r={PLUS_R + 4} fill="transparent" />
        </PartG>

        <PartG part={parts.finalNorm} order={1}>
          <Box x={M} y={normY} w={150} h={44} part={parts.finalNorm} />
        </PartG>
        <Thumb trace={trace} id="final.norm" x={M + 166} y={normY + 2} maxH={40} maxW={120} flow="final" order={1} />
        <Wire d={`M${LANE} ${normY + 44}V${outY - 2}`} flow="output" order={0} />
        <PartG part={parts.output} order={1}>
          <Box x={M} y={outY} w={174} h={56} part={parts.output} />
        </PartG>
        <text x={M + 188} y={outY + 18} className="thumb-label" data-flow="output" data-order={1}>
          logits [{trace.tokens.length} × {trace.vocab.length}]
        </text>
        <Thumb trace={trace} id="unembed" x={M + 188} y={outY + 26} maxH={30} maxW={148} flow="output" order={1} />
        <Wire d={`M${LANE} ${outY + 56}V${predY - 2}`} flow="predict" order={0} />

        <Prediction part={parts.predict} trace={trace} x={M} y={predY} w={W - 2 * M} h={PRED_H} order={1} />
      </svg>
    </TokenCount.Provider>
  )
}
