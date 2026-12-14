import { scaleLinear } from 'd3-scale'
import { divergingColor, maxAbsFinite, tokenColor } from '../../components/colors'
import { rowOf } from '../../components/display'
import { TensorGrid } from '../../components/TensorGrid'
import { Tex } from '../../components/Tex'
import { TokenChip } from '../../components/TokenChip'
import { useViewStore } from '../../store/viewStore'
import { Eq, Section, Sym } from '../shared/Eq'
import { useSelectedToken } from '../shared/useSelectedToken'
import type { VizProps } from '../types'

/** One row of values as bars around a zero line. */
function RowBars({ values, label, color }: { values: ArrayLike<number>; label: string; color: string }) {
  const W = 300
  const H = 150
  const m = Math.max(maxAbsFinite(values), 1e-6)
  const y = scaleLinear().domain([-m, m]).range([H - 10, 10])
  const fill = divergingColor(m)
  const bw = W / values.length
  return (
    <figure className="row-bars">
      <figcaption>{label}</figcaption>
      <svg width={W} height={H} role="img" aria-label={label}>
        <line x1={0} x2={W} y1={y(0)} y2={y(0)} stroke="#9a9aa6" />
        {Array.from(values, (v, i) => (
          <rect key={i} x={i * bw + 1} width={bw - 2} y={Math.min(y(v), y(0))} height={Math.abs(y(v) - y(0))} fill={fill(v)} stroke={color} strokeWidth={0.5} />
        ))}
        <text x={2} y={12} className="tick">+{m.toFixed(2)}</text>
        <text x={2} y={H - 2} className="tick">−{m.toFixed(2)}</text>
      </svg>
    </figure>
  )
}

/** LayerNorm: each token's row is centered, scaled to unit variance, then given a learned scale and shift. */
export function LayerNormView({ trace, scope }: VizProps) {
  const t = useSelectedToken(trace)
  const setSelected = useViewStore((s) => s.setSelectedToken)
  const out = trace.get(scope)
  const input = trace.get(out.inputs[0])
  const gamma = trace.get(`${scope}.weight`)
  const beta = trace.get(`${scope}.bias`)
  const d = out.shape[1]

  return (
    <>
      <Section
        n={1}
        step="rows"
        title="Normalize every token’s row"
        intro="Each row (one token) is treated on its own: subtract its mean, divide by its standard deviation, then multiply by γ and add β (both learned, one number per column)."
      >
        <Tex block>{'y = \\frac{x - \\operatorname{mean}(x)}{\\sqrt{\\operatorname{var}(x) + \\varepsilon}} \\cdot \\gamma + \\beta'}</Tex>
        <Eq>
          <TensorGrid label="Input" traceId={input.id} data={input.data} shape={input.shape} rowTokens={trace.tokens} highlightRows={new Set([t])} cellSize={16} />
          <Sym note="LayerNorm">→</Sym>
          <TensorGrid label="Output" traceId={out.id} data={out.data} shape={out.shape} rowTokens={trace.tokens} highlightRows={new Set([t])} cellSize={16} />
        </Eq>
        <Eq>
          <TensorGrid label={<Tex>{'\\gamma\\ \\text{(scale)}'}</Tex>} traceId={gamma.id} data={gamma.data} shape={gamma.shape} cellSize={16} />
          <TensorGrid label={<Tex>{'\\beta\\ \\text{(shift)}'}</Tex>} traceId={beta.id} data={beta.data} shape={beta.shape} cellSize={16} />
        </Eq>
      </Section>

      <Section n={2} step="one" title="One token, before and after" intro="Pick a token. Before, its values can sit anywhere; after, they are centered on zero with a similar spread for every token.">
        <div className="token-picker" role="group" aria-label="Token">
          {trace.tokens.map((tok, i) => (
            <TokenChip key={i} token={tok} position={i} selected={i === t} onClick={() => setSelected(i)} />
          ))}
        </div>
        <div className="view-columns">
          <RowBars values={rowOf(input.data, d, t)} label={`“${trace.tokens[t]}” before`} color={tokenColor(t)} />
          <Sym>→</Sym>
          <RowBars values={rowOf(out.data, d, t)} label={`“${trace.tokens[t]}” after`} color={tokenColor(t)} />
        </div>
      </Section>
    </>
  )
}
