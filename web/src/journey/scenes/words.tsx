import { useState } from 'react'
import { maxAbsFinite } from '../../components/colors'
import { NumberStrip } from '../../components/NumberStrip'
import { nearestWords } from '../../engine'
import { Word } from '../parts/Word'
import { FIRST_THE, LAST_THE, rowAt } from '../run'
import type { SceneProps } from '../scene'

/** Tap a word and it unrolls into its numbers. */
export function NumbersScene({ run, onDone }: SceneProps) {
  const [open, setOpen] = useState<readonly number[]>([])
  const { story } = run
  const maxAbs = maxAbsFinite(story.get('embed.tok').data)
  const turn = (i: number) => {
    if (open.includes(i)) return
    const next = [...open, i]
    setOpen(next)
    if (next.length === story.tokens.length - 1) onDone()
  }
  return (
    <div className="j-turns">
      {story.tokens.slice(1).map((t, n) => {
        const i = n + 1
        return (
          <div key={i} className="j-turn">
            <Word token={t} position={i} onClick={() => turn(i)} state={open.includes(i) ? 'lit' : undefined} />
            {open.includes(i) ? (
              <div className="unroll">
                <NumberStrip values={rowAt(story, 'embed.tok', i)} maxAbs={maxAbs} label={`The numbers for ${t}`} />
              </div>
            ) : (
              <span className="j-waiting" />
            )}
          </div>
        )
      })}
    </div>
  )
}

const PROBE = 'sat'
const PROBE_OPTIONS = ['cheese', 'stood', 'sleepy']

/** Which word's numbers look most like the given one's? */
export function SimilarScene({ run, onDone }: SceneProps) {
  const [pick, setPick] = useState<string | null>(null)
  const { weights } = run
  const table = weights.params.get('embed.tok.weight')!
  const d = table.shape[1]
  const id = (w: string) => weights.vocab.indexOf(w)
  const numbers = (w: string) => table.data.slice(id(w) * d, (id(w) + 1) * d)
  const all = nearestWords(weights, id(PROBE), weights.vocab.length)
  const score = (w: string) => all.find((n) => n.id === id(w))!.score
  const best = PROBE_OPTIONS.reduce((a, b) => (score(b) > score(a) ? b : a))
  const maxAbs = maxAbsFinite(table.data)
  return (
    <div className="j-compare">
      <div className="j-compare-row">
        <span className="j-plain">{PROBE}</span>
        <div className="unroll">
          <NumberStrip values={numbers(PROBE)} maxAbs={maxAbs} label={`The numbers for ${PROBE}`} />
        </div>
      </div>
      <div className="j-compare-row">
        <span className="j-plain">{pick ?? '?'}</span>
        {pick ? (
          <div className="unroll" key={pick}>
            <NumberStrip values={numbers(pick)} maxAbs={maxAbs} label={`The numbers for ${pick}`} />
          </div>
        ) : (
          <span className="j-waiting" />
        )}
      </div>
      <div className="j-meter" role="status">
        <span>different</span>
        <span className="gb-track">
          <span className="gb-fill accent" style={{ width: pick ? `${Math.max(2, score(pick) * 100)}%` : 0 }} />
        </span>
        <span>alike</span>
        <b>{pick ? score(pick).toFixed(2).replace('-', '−') : ''}</b>
      </div>
      <div className="j-choices">
        {PROBE_OPTIONS.map((w) => (
          <button
            key={w}
            type="button"
            className="j-choice"
            aria-pressed={w === pick}
            onClick={() => {
              setPick(w)
              if (w === best) onDone()
            }}
          >
            {w}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Word + place = what the model reads. The two "the"s share the first row only. */
export function OrderScene({ run, onDone }: SceneProps) {
  const [at, setAt] = useState(LAST_THE)
  const { story } = run
  const ids = ['embed.tok', 'embed.pos', 'embed.out']
  const maxAbs = Math.max(...ids.map((id) => maxAbsFinite(story.get(id).data)))
  const names = [`the word “${story.tokens[at]}”`, `being word ${at}`, 'what the model reads']
  return (
    <>
      <div className="j-words">
        {story.tokens.slice(1).map((t, n) => {
          const i = n + 1
          const isThe = i === FIRST_THE || i === LAST_THE
          return (
            <Word
              key={i}
              token={t}
              position={i}
              state={i === at ? 'lit' : isThe ? undefined : 'dim'}
              label={`${t}, word ${i}`}
              onClick={
                isThe
                  ? () => {
                      setAt(i)
                      if (i !== LAST_THE) onDone()
                    }
                  : undefined
              }
            />
          )
        })}
      </div>
      <div className="j-sum">
        {ids.map((id, r) => (
          <div key={id} className="j-sum-row">
            <span className="mm-op">{['', '+', '='][r]}</span>
            <span>{names[r]}</span>
            <NumberStrip values={rowAt(story, id, at)} maxAbs={maxAbs} label={names[r]} />
          </div>
        ))}
      </div>
    </>
  )
}
