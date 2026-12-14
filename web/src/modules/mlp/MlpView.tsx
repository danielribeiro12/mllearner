import { rowOf } from '../../components/display'
import { TensorGrid } from '../../components/TensorGrid'
import { Tex } from '../../components/Tex'
import { TokenChip } from '../../components/TokenChip'
import { useViewStore } from '../../store/viewStore'
import { Eq, Section, Sym } from '../shared/Eq'
import { OpLink } from '../shared/OpLink'
import { useSelectedToken } from '../shared/useSelectedToken'
import type { VizProps } from '../types'
import { GeluScatter } from './GeluScatter'
import { NetworkDiagram } from './NetworkDiagram'
import './mlp.css'

/** The feed-forward network: a 16 → 64 → 16 neural network applied to each token separately. */
export function MlpView({ trace, scope }: VizProps) {
  const t = useSelectedToken(trace)
  const setSelected = useViewStore((s) => s.setSelectedToken)
  const ev = (suffix: string) => trace.get(`${scope}.${suffix}`)
  const norm = ev('norm')
  const up = ev('up')
  const gelu = ev('gelu')
  const down = ev('down')
  const d = norm.shape[1]
  const hidden = up.shape[1]

  return (
    <>
      <Section
        n={1}
        step="net"
        title="The network for one token"
        intro="The same small network runs on every token separately. Pick a token to see its numbers flow through: 16 inputs fan out to 64 hidden units, pass through GELU, and are combined back into 16 outputs."
      >
        <div className="token-picker" role="group" aria-label="Token">
          {trace.tokens.map((tok, i) => (
            <TokenChip key={i} token={tok} position={i} selected={i === t} onClick={() => setSelected(i)} />
          ))}
        </div>
        <NetworkDiagram
          input={rowOf(norm.data, d, t)}
          pre={rowOf(up.data, hidden, t)}
          post={rowOf(gelu.data, hidden, t)}
          output={rowOf(down.data, d, t)}
          wUp={ev('up.weight').data}
          wDown={ev('down.weight').data}
        />
        <Tex block>{'\\text{FFN}(x) = \\operatorname{GELU}(x\\,W_{up} + b_{up})\\,W_{down} + b_{down}'}</Tex>
      </Section>

      <Section n={2} step="gelu" title="GELU: the non-linearity" intro="Without a bend between the two layers they would collapse into one matrix. GELU keeps positive values, squashes negatives toward zero.">
        <div className="view-columns">
          <GeluScatter pre={up.data} post={gelu.data} hidden={hidden} selected={t} />
          <p className="muted lines-help">
            Each dot is one hidden unit for one token: its value before GELU (x) and after (y). The colored dots belong to “{trace.tokens[t]}”.
          </p>
        </div>
      </Section>

      <Section n={3} step="all" title="All tokens at once, as matrices" intro="In practice every token goes through together: each row below is one token.">
        <Eq>
          <TensorGrid label="Normalized input" traceId={norm.id} data={norm.data} shape={norm.shape} rowTokens={trace.tokens} highlightRows={new Set([t])} cellSize={10} />
          <OpLink event="up.matmul">×</OpLink>
          <TensorGrid label={<Tex>{'W_{up}'}</Tex>} traceId={ev('up.weight').id} data={ev('up.weight').data} shape={ev('up.weight').shape} cellSize={5} />
          <Sym note="+ bias">=</Sym>
          <TensorGrid label="Hidden" traceId={up.id} data={up.data} shape={up.shape} highlightRows={new Set([t])} cellSize={6} />
        </Eq>
        <Eq>
          <OpLink event="gelu" note="GELU">→</OpLink>
          <TensorGrid label="After GELU" traceId={gelu.id} data={gelu.data} shape={gelu.shape} rowTokens={trace.tokens} highlightRows={new Set([t])} cellSize={6} />
          <OpLink event="down.matmul">×</OpLink>
          <TensorGrid label={<Tex>{'W_{down}'}</Tex>} traceId={ev('down.weight').id} data={ev('down.weight').data} shape={ev('down.weight').shape} cellSize={5} />
          <Sym note="+ bias">=</Sym>
          <TensorGrid label="Output" traceId={down.id} data={down.data} shape={down.shape} highlightRows={new Set([t])} cellSize={10} />
        </Eq>
      </Section>
    </>
  )
}
