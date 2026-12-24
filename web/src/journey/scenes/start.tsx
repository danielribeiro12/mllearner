import { useState } from 'react'
import { formatPct } from '../../components/display'
import { GuessBars } from '../../components/GuessBars'
import { topGuesses } from '../../components/guesses'
import { morph } from '../morph'
import { Word } from '../parts/Word'
import type { SceneProps } from '../scene'

const CHOICES = ['fox', 'cheese', 'hill']

/** The visitor finishes the sentence, then the model does. */
export function FinishScene({ run, onDone }: SceneProps) {
  const [mine, setMine] = useState<string | null>(null)
  const guesses = topGuesses(run.story)
  const [top] = guesses
  const pick = (word: string) => {
    morph(() => {
      setMine(word)
      onDone(
        <>
          {word === top.word ? 'You agree with' : 'You surprised'} a tiny AI that runs right here in your browser. It says “{top.word}”, {formatPct(top.p)} sure.
          Guessing the next word is all it does. Let’s see how.
        </>,
      )
    })
  }
  return (
    <>
      <div className="j-words big">
        {run.story.tokens.slice(1).map((t, i) => (
          <Word key={i} token={t} position={i + 1} />
        ))}
        <span className={mine ? 'j-blank filled' : 'j-blank'} style={{ viewTransitionName: mine ? `choice-${mine}` : 'blank' }}>
          {mine ?? '?'}
        </span>
      </div>
      {mine === null ? (
        <div className="j-choices" role="group" aria-label="What comes next?">
          {CHOICES.map((w) => (
            <button key={w} type="button" className="j-choice" style={{ viewTransitionName: `choice-${w}` }} onClick={() => pick(w)}>
              {w}
            </button>
          ))}
        </div>
      ) : (
        <div className="j-card rise">
          <h2>What the model guesses</h2>
          <GuessBars guesses={guesses} />
        </div>
      )}
    </>
  )
}
