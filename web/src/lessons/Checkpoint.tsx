import { useState } from 'react'
import { useTraceContext } from '../components/traceContext'
import { useModelStore } from '../store/modelStore'
import { useViewStore } from '../store/viewStore'
import { useZoomTo } from '../modules/zoom/useZoomTo'
import { getCheckpoint } from './checkpoints'
import { useProgress } from './progress'
import './lessons.css'

/** Predict, then reveal: the learner commits to a guess before seeing the real answer. */
export function Checkpoint({ id }: { id: string }) {
  const trace = useTraceContext()
  const weights = useModelStore((s) => s.weights)
  const record = useProgress((s) => s.record)
  const done = useProgress((s) => s.answered[id])
  const setKnockouts = useViewStore((s) => s.setKnockouts)
  const zoomTo = useZoomTo()
  // The guess belongs to one sentence: a new sentence asks again.
  const [guess, setGuess] = useState<{ option: string; sentence: string } | null>(null)
  if (!trace || !weights) return null

  const c = getCheckpoint(id)
  const ctx = { trace, weights }
  const options = c.options(ctx)
  const sentence = trace.ids.join(',')
  const picked = guess?.sentence === sentence ? guess.option : null

  if (options.length < 2) {
    return <div className="checkpoint muted">Add a word to the sentence to try this checkpoint.</div>
  }
  const answer = c.answer(ctx)
  const choose = (option: string) => {
    if (picked) return
    setGuess({ option, sentence })
    record(id, option === answer)
  }

  return (
    <div className="checkpoint">
      <div className="cp-head">
        <span className="cp-badge">Predict</span>
        {done !== undefined && !picked && <span className="cp-done">✓ answered before</span>}
      </div>
      <p className="cp-question">{c.question(ctx)}</p>
      <div className="cp-options" role="group" aria-label="Your prediction">
        {options.map((o) => {
          const state = !picked ? '' : o.id === answer ? 'right' : o.id === picked ? 'wrong' : 'other'
          return (
            <button key={o.id} type="button" className={`cp-option ${state}`} onClick={() => choose(o.id)} disabled={!!picked && state === 'other'} aria-pressed={o.id === picked}>
              {o.label}
            </button>
          )
        })}
      </div>
      {picked && (
        <div className={picked === answer ? 'cp-reveal right' : 'cp-reveal wrong'} role="status">
          <b>{picked === answer ? 'Right.' : 'Not quite.'}</b> {c.explain(ctx)}
          <div className="cp-actions">
            {c.tryIt && (
              <button
                type="button"
                onClick={() => {
                  if (c.tryIt?.knockouts) setKnockouts(c.tryIt.knockouts)
                  if (c.tryIt?.to) zoomTo(c.tryIt.to)
                }}
              >
                {c.tryIt.label}
              </button>
            )}
            <button type="button" className="link" onClick={() => setGuess(null)}>
              Ask me again
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
