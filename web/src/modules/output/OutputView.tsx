import { rowOf, topK } from '../../components/display'
import { ProbBars } from '../../components/ProbBars'
import { TensorGrid } from '../../components/TensorGrid'
import { Tex } from '../../components/Tex'
import { TokenChip } from '../../components/TokenChip'
import { useViewStore } from '../../store/viewStore'
import { Eq, Section, Sym } from '../shared/Eq'
import { OpLink } from '../shared/OpLink'
import { useSelectedToken } from '../shared/useSelectedToken'
import type { VizProps } from '../types'

/** From the final vectors to a probability for every word. */
export function OutputView({ trace }: VizProps) {
  const t = useSelectedToken(trace)
  const setSelected = useViewStore((s) => s.setSelectedToken)
  const x = trace.get('final.norm')
  const w = trace.get('unembed.weight')
  const logits = trace.get('unembed')
  const probs = trace.get('probs')
  const V = trace.vocab.length
  const row = new Set([t])
  const p = rowOf(probs.data, V, t)
  const best = topK(p, 10)
  const nextActual = trace.tokens[t + 1]

  return (
    <>
      <Section
        n={1}
        step="logits"
        title="Score every word"
        intro="Each token’s final vector is multiplied by a 16 × 56 matrix: one column per vocabulary word. The result is a score (logit) for every word, at every position."
      >
        <Eq>
          <TensorGrid label="Final vectors" traceId={x.id} data={x.data} shape={x.shape} rowTokens={trace.tokens} highlightRows={row} cellSize={10} />
          <OpLink event="unembed.matmul">×</OpLink>
          <TensorGrid label={<Tex>{'W_{out}'}</Tex>} traceId={w.id} data={w.data} shape={w.shape} colLabels={trace.vocab} cellSize={8} />
          <Sym note="+ bias">=</Sym>
          <TensorGrid label="Logits" traceId={logits.id} data={logits.data} shape={logits.shape} colLabels={trace.vocab} highlightRows={row} cellSize={8} />
        </Eq>
      </Section>

      <Section n={2} step="probs" title="Turn scores into probabilities" intro="Softmax makes each row positive and sum to 1. Row by row, it is the model’s guess for the word that comes next.">
        <Tex block>{'p_i = \\frac{e^{z_i}}{\\sum_j e^{z_j}}'}</Tex>
        <Eq>
          <TensorGrid label="Logits" traceId={logits.id} data={logits.data} shape={logits.shape} rowTokens={trace.tokens} highlightRows={row} cellSize={7} />
          <OpLink event="probs" note="softmax per row">→</OpLink>
          <TensorGrid label="Probabilities" traceId={probs.id} data={probs.data} shape={probs.shape} colLabels={trace.vocab} highlightRows={row} cellSize={7} />
        </Eq>
      </Section>

      <Section n={3} step="next" title="The prediction" intro="Pick a position to see what the model expects next there. The last position is the real prediction; earlier ones show what it would have guessed mid-sentence.">
        <div className="token-picker" role="group" aria-label="Token">
          {trace.tokens.map((tok, i) => (
            <TokenChip key={i} token={tok} position={i} selected={i === t} onClick={() => setSelected(i)} />
          ))}
        </div>
        <p className="muted">
          After “{trace.tokens.slice(1, t + 1).join(' ') || trace.tokens[0]}”
          {nextActual ? `, the sentence actually continues with “${nextActual}”.` : ', the model predicts:'}
        </p>
        <ProbBars items={best.map((i) => ({ label: trace.vocab[i], p: p[i] }))} width={320} />
      </Section>
    </>
  )
}
