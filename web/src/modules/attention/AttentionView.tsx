import { useState } from 'react'
import { AttentionArcs } from '../../components/AttentionArcs'
import { maxAbsFinite } from '../../components/colors'
import { transposed } from '../../components/display'
import { KnockToggle } from '../../components/KnockToggle'
import { TensorGrid } from '../../components/TensorGrid'
import { Tex } from '../../components/Tex'
import { Eq, Section, Sym } from '../shared/Eq'
import { OpLink } from '../shared/OpLink'
import { useSelectedToken } from '../shared/useSelectedToken'
import type { VizProps } from '../types'
import { useViewStore } from '../../store/viewStore'
import './attention.css'

const QKV = [
  { name: 'q', label: 'Queries Q', what: 'what each token is looking for' },
  { name: 'k', label: 'Keys K', what: 'what each token offers to be found by' },
  { name: 'v', label: 'Values V', what: 'what each token passes on when read' },
] as const

/** Multi-head attention, op by op, for one block. */
export function AttentionView({ trace, scope }: VizProps) {
  const [head, setHead] = useState(0)
  const selected = useSelectedToken(trace)
  const setSelected = useViewStore((s) => s.setSelectedToken)
  const knockouts = useViewStore((s) => s.knockouts)
  const nHead = trace.byScope(`${scope}.head`).filter((e) => e.id.endsWith('.weights')).length
  const tokens = trace.tokens
  const T = tokens.length
  const ev = (suffix: string) => trace.get(`${scope}.${suffix}`)
  const h = `head.${head}`
  const k = ev(`${h}.k`)
  const kT = transposed(k.data, T, k.shape[1])
  const scoreMax = Math.max(maxAbsFinite(ev(`${h}.scores`).data), maxAbsFinite(ev(`${h}.scaled`).data))
  const dHead = k.shape[1]

  return (
    <>
      <Section
        step="who"
        title="Who looks at whom"
        intro="Each arrow points from a word to an earlier word it reads from (or to itself). The thicker the arrow, the more it reads. Pick a word to see its arrows, or change the sentence and watch them move."
      >
        <AttentionArcs trace={trace} scope={scope} selected={selected} onSelect={setSelected} off={knockouts} />
      </Section>

      <Section
        n={1}
        step="qkv"
        title="Make queries, keys and values"
        intro="Every token’s normalized vector is multiplied by three learned matrices, giving three new vectors per token: a query (what it is looking for), a key (what it offers to others’ queries) and a value (what it passes on when attended to). Each output row belongs to one token."
      >
        <div className="qkv">
          <TensorGrid label="Normalized input X" traceId={ev('norm').id} data={ev('norm').data} shape={ev('norm').shape} rowTokens={tokens} cellSize={12} />
          <div className="qkv-rows">
            {QKV.map(({ name, label, what }) => (
              <Eq key={name}>
                <OpLink event={`${name}.matmul`}>×</OpLink>
                <TensorGrid label={<Tex>{`W_${name.toUpperCase()}`}</Tex>} traceId={ev(`${name}.weight`).id} data={ev(`${name}.weight`).data} shape={ev(`${name}.weight`).shape} cellSize={6} />
                <Sym note="+ bias">=</Sym>
                <TensorGrid label={label} traceId={ev(name).id} data={ev(name).data} shape={ev(name).shape} cellSize={9} colDividers={[dHead]} />
                <span className="muted qkv-what">{what}</span>
              </Eq>
            ))}
          </div>
        </div>
        <p className="muted">The divider splits each matrix into {nHead} heads of {dHead} columns. Each head works on its own slice.</p>
      </Section>

      <Section n={2} step="head" title="Inside one head" intro="Pick a head. Its query and key slices are compared with a dot product for every pair of tokens.">
        <div className="tabs" role="group" aria-label="Attention head">
          {Array.from({ length: nHead }, (_, i) => (
            <button key={i} type="button" aria-pressed={i === head} onClick={() => setHead(i)}>
              Head {i + 1}
            </button>
          ))}
        </div>
        <p className="head-switch">
          <KnockToggle unit={`${scope}.${h}`}>
            {knockouts.includes(`${scope}.${h}`)
              ? `Head ${head + 1} is switched off: its output is replaced by zeros before the heads are combined.`
              : `Head ${head + 1} is on. Switch it off to see what the model loses without it.`}
          </KnockToggle>
        </p>

        <h3>Scores: how well each query matches each key</h3>
        <Eq>
          <TensorGrid label={<Tex>{'Q_h'}</Tex>} traceId={ev(`${h}.q`).id} data={ev(`${h}.q`).data} shape={ev(`${h}.q`).shape} rowTokens={tokens} cellSize={14} />
          <OpLink event={`${h}.scores`}>×</OpLink>
          <TensorGrid label={<Tex>{'K_h^\\top'}</Tex>} data={kT} shape={[k.shape[1], T]} colTokens={tokens} cellSize={14} />
          <Sym>=</Sym>
          <TensorGrid label="Scores" traceId={ev(`${h}.scores`).id} data={ev(`${h}.scores`).data} shape={[T, T]} rowTokens={tokens} colTokens={tokens} cellSize={24} maxAbs={scoreMax} />
        </Eq>

        <h3>Scale, hide the future, normalize</h3>
        <Eq>
          <TensorGrid label="Scores" traceId={ev(`${h}.scores`).id} data={ev(`${h}.scores`).data} shape={[T, T]} cellSize={20} maxAbs={scoreMax} />
          <OpLink event={`${h}.scaled`} note={`÷ √${dHead} keeps them small`}>→</OpLink>
          <TensorGrid label="Scaled" traceId={ev(`${h}.scaled`).id} data={ev(`${h}.scaled`).data} shape={[T, T]} cellSize={20} maxAbs={scoreMax} />
          <OpLink event={`${h}.masked`} note="a token may not look at later tokens">→</OpLink>
          <TensorGrid label="Causal mask" traceId={ev(`${h}.masked`).id} data={ev(`${h}.masked`).data} shape={[T, T]} cellSize={20} maxAbs={scoreMax} />
          <OpLink event={`${h}.weights`} note="softmax per row: each row sums to 1">→</OpLink>
          <TensorGrid label="Attention weights" traceId={ev(`${h}.weights`).id} data={ev(`${h}.weights`).data} shape={[T, T]} rowTokens={tokens} colTokens={tokens} cellSize={24} />
        </Eq>
        <p className="muted">Each row of the attention weights is one word’s arrows for this head in the diagram at the top.</p>
        <Tex block>{`\\text{weights} = \\operatorname{softmax}\\!\\left(\\frac{Q_h K_h^\\top}{\\sqrt{${dHead}}} + \\text{mask}\\right)`}</Tex>

        <h3>Mix the values</h3>
        <Eq>
          <TensorGrid label="Attention weights" traceId={ev(`${h}.weights`).id} data={ev(`${h}.weights`).data} shape={[T, T]} rowTokens={tokens} cellSize={18} />
          <OpLink event={`${h}.out`}>×</OpLink>
          <TensorGrid label={<Tex>{'V_h'}</Tex>} traceId={ev(`${h}.v`).id} data={ev(`${h}.v`).data} shape={ev(`${h}.v`).shape} rowTokens={tokens} cellSize={14} />
          <Sym>=</Sym>
          <TensorGrid label={`Head ${head + 1} output`} traceId={ev(`${h}.out`).id} data={ev(`${h}.out`).data} shape={ev(`${h}.out`).shape} rowTokens={tokens} cellSize={14} />
          <span className="muted qkv-what">each row is a weighted average of the value rows it attends to</span>
        </Eq>
      </Section>

      <Section n={3} step="merge" title="Combine the heads" intro="The heads’ outputs are placed side by side and mixed by one more learned matrix. The result is the update added to the residual stream.">
        <Eq>
          <TensorGrid label="Heads side by side" traceId={ev('concat').id} data={ev('concat').data} shape={ev('concat').shape} rowTokens={tokens} cellSize={12} colDividers={[dHead]} />
          <OpLink event="proj.matmul">×</OpLink>
          <TensorGrid label={<Tex>{'W_O'}</Tex>} traceId={ev('proj.weight').id} data={ev('proj.weight').data} shape={ev('proj.weight').shape} cellSize={8} />
          <Sym note="+ bias">=</Sym>
          <TensorGrid label="Attention output" traceId={ev('proj').id} data={ev('proj').data} shape={ev('proj').shape} rowTokens={tokens} cellSize={12} />
        </Eq>
      </Section>
    </>
  )
}
