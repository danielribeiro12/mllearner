import { useState } from 'react'
import { formatNum, formatPct, rowOf, wordLabel } from '../components/display'
import { useExperiment } from '../pages/experiment'
import { MatMul } from './MatMul'
import { WordChoice } from './WordChoice'

const MAKERS = [
  { key: 'q', name: 'Query', what: 'what each word is looking for' },
  { key: 'k', name: 'Key', what: 'what each word offers to be found by' },
  { key: 'v', name: 'Value', what: 'what each word hands over when it is found' },
] as const

function HeadChoice({ head, count, onChange }: { head: number; count: number; onChange(h: number): void }) {
  return (
    <div className="segments" role="group" aria-label="Head">
      {Array.from({ length: count }, (_, h) => (
        <button key={h} type="button" aria-pressed={h === head} onClick={() => onChange(h)}>
          Head {h + 1}
        </button>
      ))}
    </div>
  )
}

/** Cells shrink as the sentence grows, so a full one still fits. */
const cellFor = (words: number) => (words > 10 ? 16 : words > 6 ? 22 : 30)

/** Queries, keys and values: three matrix multiplications on the same input. */
export function MakersDetail({ scope }: { scope: string }) {
  const { trace, selected } = useExperiment()
  const [at, setAt] = useState(0)
  const m = MAKERS[at]
  return (
    <>
      <div className="segments" role="group" aria-label="Which list">
        {MAKERS.map((x, i) => (
          <button key={x.key} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
            {x.name}
          </button>
        ))}
      </div>
      <p>
        <b>{m.name}:</b> {m.what}.
      </p>
      <MatMul
        key={m.key}
        trace={trace}
        id={`${scope}.${m.key}.matmul`}
        labels={['The words’ numbers', `Learned ${m.name.toLowerCase()} table`, `${m.name} for each word`]}
        rowNames={trace.tokens}
        tokens="rows"
        cells={[14, 14, 14]}
        start={{ row: selected, col: 0 }}
        describe={(r, c) => ({ a: `the numbers for “${wordLabel(trace.tokens[r])}”`, b: `column ${c + 1} of the learned table` })}
      />
      <p className="panel-note">A small learned adjustment is added to each result. Head 1 then uses the first 8 columns and head 2 the last 8.</p>
    </>
  )
}

/** Queries × keys = scores, and the steps from a score to a percentage. */
export function ScoresDetail({ scope, head, read, onHead }: { scope: string; head: number; read: number; onHead(h: number): void }) {
  const { trace, weights, selected } = useExperiment()
  const h = `${scope}.head.${head}`
  const T = trace.tokens.length
  const row = (id: string) => rowOf(trace.get(`${h}.${id}`).data, T, selected)
  const [scores, scaled, shares] = [row('scores'), row('scaled'), row('weights')]
  const word = wordLabel(trace.tokens[selected])
  const divisor = Math.sqrt(weights.config.d_head)
  const cell = cellFor(T)
  return (
    <>
      <HeadChoice head={head} count={weights.config.n_head} onChange={onHead} />
      <h3>1. Compare every query with every key</h3>
      <MatMul
        key={`${h}:${selected}:${read}`}
        trace={trace}
        id={`${h}.scores`}
        labels={['Queries', 'Keys', 'Scores']}
        rowNames={trace.tokens}
        colNames={trace.tokens}
        tokens="both"
        cells={[cell, cell, cell]}
        start={{ row: selected, col: Math.min(read, selected) }}
        describe={(r, c) => ({ a: `the query of “${wordLabel(trace.tokens[r])}”`, b: `the key of “${wordLabel(trace.tokens[c])}”` })}
      />
      <h3>2. Turn one word’s scores into percentages</h3>
      <WordChoice />
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>“{word}” looks at</th>
              <th>Score</th>
              <th>Divided by {divisor.toFixed(2)}</th>
              <th>Share of attention</th>
            </tr>
          </thead>
          <tbody>
            {trace.tokens.map((t, i) => (
              <tr key={i} className={i > selected ? 'hidden-row' : undefined}>
                <th scope="row">{wordLabel(t)}</th>
                <td>{formatNum(scores[i])}</td>
                <td>{i > selected ? 'comes later, so hidden' : formatNum(scaled[i])}</td>
                <td>
                  <b>{i > selected ? '0%' : formatPct(shares[i])}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="panel-note">
        Dividing keeps the scores moderate. Later words are hidden, because when the model writes they don’t exist yet. The last step
        (softmax) turns the scores into shares that add up to 100%.
      </p>
    </>
  )
}

/** Attention weights × values: each word's new information is a blend of what it looked at. */
export function BlendDetail({ scope, head, onHead }: { scope: string; head: number; onHead(h: number): void }) {
  const { trace, weights, selected } = useExperiment()
  const h = `${scope}.head.${head}`
  const cell = Math.min(24, cellFor(trace.tokens.length))
  return (
    <>
      <HeadChoice head={head} count={weights.config.n_head} onChange={onHead} />
      <MatMul
        key={h}
        trace={trace}
        id={`${h}.out`}
        labels={['Shares of attention', 'Values', 'What each word picks up']}
        rowNames={trace.tokens}
        tokens="rows"
        cells={[cell, cell, cell]}
        start={{ row: selected, col: 0 }}
        describe={(r, c) => ({ a: `the shares of “${wordLabel(trace.tokens[r])}”`, b: `column ${c + 1} of the values` })}
      />
      <p className="panel-note">
        A word that gets 60% of the attention supplies 60% of the blend. The two heads’ blends are then put side by side, mixed by one
        more learned table, and added to the word.
      </p>
    </>
  )
}
