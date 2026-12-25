import { useState } from 'react'
import { useExperiment } from '../pages/experiment'
import { getCheckpoint } from './checkpoints'

/** A quick question: commit to a guess, then see the real answer. */
export function Checkpoint({ id }: { id: string }) {
  const { trace, weights } = useExperiment()
  // The guess belongs to one sentence: a new sentence asks again.
  const sentence = trace.ids.join(',')
  const [guess, setGuess] = useState<{ option: string; sentence: string } | null>(null)
  const picked = guess?.sentence === sentence ? guess.option : null

  if (trace.tokens.length < 2) return null
  const c = getCheckpoint(id)
  const ctx = { trace, weights }
  const answer = c.answer(ctx)

  return (
    <section className="card question" aria-label="Quick question">
      <h2>Quick question</h2>
      <p>{c.question(ctx)}</p>
      <div className="question-options">
        {c.options(ctx).map((o) => {
          const state = !picked ? '' : o.id === answer ? ' right' : o.id === picked ? ' wrong' : ''
          return (
            <button key={o.id} type="button" className={`btn small${state}`} onClick={() => setGuess({ option: o.id, sentence })} disabled={!!picked} aria-pressed={o.id === picked}>
              {o.label}
              {state === ' right' && ' ✓'}
              {state === ' wrong' && ' ✗'}
            </button>
          )
        })}
      </div>
      {picked && (
        <p className="question-answer" role="status">
          <b>{picked === answer ? 'Right.' : 'Not quite.'}</b> {c.explain(ctx)}{' '}
          <button type="button" className="link" onClick={() => setGuess(null)}>
            Ask me again
          </button>
        </p>
      )}
    </section>
  )
}
