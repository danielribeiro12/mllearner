import { formatNum, formatPct, rowOf, topK, wordLabel } from '../components/display'
import { GuessBars } from '../components/GuessBars'
import { topOf } from '../components/guesses'
import { sampleNext } from '../engine'
import { useExperiment } from '../pages/experiment'
import { MatMul } from './MatMul'
import { WordChoice } from './WordChoice'

/** The output layer: the word's final numbers × one column per word it could guess. */
export function ScoreDetail({ guess }: { guess: string }) {
  const { trace, selected } = useExperiment()
  return (
    <>
      <WordChoice />
      <MatMul
        key={`${selected}:${guess}`}
        trace={trace}
        id="unembed.matmul"
        labels={['Final numbers', 'Learned table, one column per word', 'Scores']}
        rowNames={trace.tokens}
        colNames={trace.vocab}
        tokens="rows"
        cells={[14, 13, 13]}
        start={{ row: selected, col: Math.max(0, trace.vocab.indexOf(guess)) }}
        describe={(r, c) => ({ a: `the final numbers for “${wordLabel(trace.tokens[r])}”`, b: `the column for “${wordLabel(trace.vocab[c])}”` })}
      />
      <p className="panel-note">A small learned adjustment per word is added too. The better the two lists match, the higher that word scores.</p>
    </>
  )
}

/** Softmax: scores to percentages. */
export function SoftmaxDetail() {
  const { trace, selected } = useExperiment()
  const V = trace.vocab.length
  const scores = rowOf(trace.get('unembed').data, V, selected)
  const probs = rowOf(trace.get('probs').data, V, selected)
  return (
    <>
      <WordChoice />
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Next word</th>
              <th>Score</th>
              <th>Percentage</th>
            </tr>
          </thead>
          <tbody>
            {topK(probs, 8).map((i) => (
              <tr key={i}>
                <th scope="row">{wordLabel(trace.vocab[i])}</th>
                <td>{formatNum(scores[i])}</td>
                <td>
                  <b>{formatPct(probs[i])}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="panel-note">
        Each extra point makes a word about 2.7 times as likely, so a small lead in score becomes a big lead in percent. All {V} words
        get a share, and the shares add up to 100%.
      </p>
    </>
  )
}

const SETTINGS = [
  { temperature: 0.5, name: 'Safer' },
  { temperature: 1, name: 'As learned' },
  { temperature: 2, name: 'Riskier' },
]

/** Temperature: the same scores, sharpened or flattened before they become percentages. */
export function RiskDetail() {
  const { trace } = useExperiment()
  return (
    <>
      <div className="three">
        {SETTINGS.map(({ temperature, name }) => (
          <div key={name}>
            <h3>
              {name}: scores ÷ {temperature}
            </h3>
            <GuessBars guesses={topOf(sampleNext(trace, { temperature, topK: 0 }, 0).probs, trace.vocab)} />
          </div>
        ))}
      </div>
      <p className="panel-note">
        Dividing by a small number stretches the gaps between scores, so the favourite wins more often. Dividing by a big number shrinks
        the gaps, so unusual words get a chance.
      </p>
    </>
  )
}
