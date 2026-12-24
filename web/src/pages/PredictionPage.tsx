import { useCallback, useState } from 'react'
import { formatPct, topK, wordLabel } from '../components/display'
import { GuessBars } from '../components/GuessBars'
import { topOf } from '../components/guesses'
import { Stepper } from '../components/Stepper'
import { ScoreDetail, SoftmaxDetail } from '../details/prediction'
import { useViewStore } from '../store/viewStore'
import { useExperiment } from './experiment'
import { guessStops } from './guessStops'
import { Page, Panel } from './Page'

/** How the guess builds up: what the model would say if it stopped after each part. */
export function PredictionPage() {
  const { trace, selected } = useExperiment()
  const { setText, toggleKnockout } = useViewStore()
  const stops = guessStops(trace, selected)
  // Guesses stay hidden until their step is reached, and start over with a new sentence or word.
  const run = `${trace.ids.join(',')}:${selected}`
  const [at, setAt] = useState({ run, step: 0, seen: 0 })
  const { step, seen } = at.run === run ? at : { step: 0, seen: 0 }
  const onStep = useCallback(
    (s: number) => setAt((old) => ({ run, step: s, seen: old.run === run ? Math.max(old.seen, s) : s })),
    [run],
  )

  const stop = stops[step]
  const answer = trace.vocab[topK(stops.at(-1)!.lens, 1)[0]]
  const guesses = topOf(stop.lens, trace.vocab)
  const before = wordLabel(trace.tokens[selected])

  return (
    <Page
      id="prediction"
      title="The guess takes shape"
      lead="The model doesn’t decide all at once. Each part nudges the guess a little. Stop it after any step to see what it would have said."
      tryThis={[
        { label: 'Use “the cat chased the”', run: () => setText('the cat chased the') },
        { label: 'Use “the mouse ate the”', run: () => setText('the mouse ate the') },
        { label: 'Switch block 1 attention on or off', run: () => toggleKnockout('block.0.attn') },
      ]}
      details={[
        {
          id: 'word-scores',
          label: 'How words get their scores',
          title: 'A score for every word',
          lead: 'At the end, the last numbers are compared with a learned column for every word the model knows. That is one more matrix multiplication.',
          body: <ScoreDetail guess={answer} />,
        },
        {
          id: 'softmax',
          label: 'From scores to percentages',
          title: 'From scores to percentages',
          lead: 'Scores can be any size. A rule called softmax turns them into percentages.',
          body: <SoftmaxDetail />,
        },
      ]}
      question="lens-settle"
      terms={[
        { term: 'Probability', meaning: 'How likely the model thinks each word is. All the words together add up to 100%.' },
        { term: 'Softmax', meaning: 'The rule that turns the model’s raw scores into those percentages.' },
        { term: 'Logit lens', meaning: 'The trick used on this page: reading out a guess before the model has finished.' },
      ]}
    >
      <Panel title={`What comes after “${before}”?`} hint="Press play, or step through at your own pace.">
        <div className="split even">
          <ol className="steps">
            {stops.map((s, i) => {
              const [g] = topOf(s.lens, trace.vocab, 1)
              return (
                <li key={s.point}>
                  <button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => onStep(i)}>
                    <span className="step-n">{i + 1}</span>
                    <span className="step-name">{s.title}</span>
                    <span className="step-guess">{i <= seen ? `${wordLabel(g.word)} ${formatPct(g.p)}` : '?'}</span>
                  </button>
                </li>
              )
            })}
          </ol>
          <div>
            <h3>{step === 0 ? 'Before any thinking' : `After ${stop.title.toLowerCase()}`}</h3>
            <GuessBars guesses={guesses} highlight={seen === stops.length - 1 ? answer : guesses[0].word} />
          </div>
        </div>
        <Stepper count={stops.length} step={step} onStep={onStep} />
      </Panel>
    </Page>
  )
}
