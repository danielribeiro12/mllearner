import { topK } from '../../components/display'
import { TokenChip } from '../../components/TokenChip'
import { useViewStore } from '../../store/viewStore'
import { Section } from '../shared/Eq'
import { useSelectedToken } from '../shared/useSelectedToken'
import type { VizProps } from '../types'
import { journey } from './journey'
import { Ladder } from './Ladder'
import { LensChart } from './LensChart'
import './token.css'

/** One token's trip up the residual stream, with the logit lens at every stop. */
export function TokenView({ trace }: VizProps) {
  const t = useSelectedToken(trace)
  const setSelected = useViewStore((s) => s.setSelectedToken)
  const stops = journey(trace, t)
  const [answer] = topK(stops.at(-1)!.lens, 1)
  const word = trace.vocab[answer]

  return (
    <>
      <div className="token-pick">
        Following{' '}
        {trace.tokens.map((tok, i) => (
          <TokenChip key={i} token={tok} position={i} selected={i === t} onClick={() => setSelected(i)} />
        ))}
      </div>

      <Section
        n={1}
        step="ladder"
        title="Up the residual stream"
        intro={
          <>
            Each token’s vector rides up the stream, and every attention and feed-forward step adds an edit to it. The{' '}
            <b>logit lens</b> asks: if we sent the vector straight to the output layer now, what would the model predict
            next? The final answer, <b>“{word}”</b>, is outlined wherever it appears.
          </>
        }
      >
        <Ladder stops={stops} vocab={trace.vocab} answer={answer} />
      </Section>

      <Section
        n={2}
        step="chart"
        title={`When does the model settle on “${word}”?`}
        intro="The probability of the final answer after each step. A big jump shows the step that did the work; hover a point for the top guess at that moment."
      >
        <LensChart stops={stops} vocab={trace.vocab} answer={answer} />
      </Section>
    </>
  )
}
