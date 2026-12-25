import { ArcRow } from '../components/ArcRow'
import { GuessBars } from '../components/GuessBars'
import { wordLabel } from '../components/display'
import { topOf } from '../components/guesses'
import { RiskDetail } from '../details/prediction'
import { usePrefersReducedMotion } from '../components/usePrefersReducedMotion'
import { sampleNext } from '../engine'
import { useViewStore } from '../store/viewStore'
import { useExperiment } from './experiment'
import { Page } from './Page'
import { useGeneration } from './useGeneration'

/** Guess, pick, repeat: the model writes one word at a time. */
export function WritePage() {
  const { trace, weights, text } = useExperiment()
  const { setText, sampling, setSampling, knockouts } = useViewStore()
  const reduced = usePrefersReducedMotion()
  const maxTokens = weights.config.block_size
  const g = useGeneration({ trace, settings: sampling, text, setText, maxTokens, reduced })
  const sample = g.pending ?? sampleNext(trace, sampling, 0)
  const picked = g.pending ? trace.vocab[g.pending.chosen] : null
  const guesses = topOf(sample.probs, trace.vocab)
  // A risky pick can come from far down the list: show it anyway.
  if (picked && !guesses.some((x) => x.word === picked)) guesses.splice(-1, 1, { word: picked, p: sample.probs[g.pending!.chosen] })
  const last = trace.tokens.length - 1
  const t = sampling.temperature

  return (
    <Page
      id="write"
      title="Guess, add, repeat"
      lead="To write, the model picks one of its guesses, adds it to the sentence and starts over. The arrows show what the newest word looks back at."
      sentence={
        <ArcRow trace={trace} heads={[0]} reader={last} off={knockouts}>
          {!g.full && <span className={picked ? 'blank filled' : 'blank'}>{picked ? wordLabel(picked) : '?'}</span>}
        </ArcRow>
      }
      tryThis={[
        { label: 'Always pick the top guess', run: () => setSampling({ temperature: 0 }) },
        { label: 'Take more risks', run: () => setSampling({ temperature: 2 }) },
        { label: 'Start over from “the cat”', run: () => setText('the cat') },
      ]}
      details={[
        {
          id: 'risk',
          label: 'What the slider does',
          title: 'What the risk slider does',
          lead: 'The slider divides every score by a number, called the temperature, before the scores become percentages.',
          body: <RiskDetail />,
        },
      ]}
      question="greedy"
      terms={[
        { term: 'Sampling', meaning: 'Picking the next word by chance, where likelier words win more often.' },
        { term: 'Temperature', meaning: 'The proper name for the risk slider.' },
        { term: 'Context window', meaning: `How much text the model can read at once. Here it is ${maxTokens} words, counting the start marker.` },
      ]}
    >
      <div className="side">
        <div className="writer">
          <div className="row">
            <button type="button" className="btn primary" onClick={g.pick} disabled={!g.canPick || g.auto} aria-busy>
              Write one word
            </button>
            <button type="button" className="btn" onClick={() => g.setAuto(!g.auto)} disabled={g.full}>
              {g.auto ? 'Stop' : 'Finish the sentence'}
            </button>
            <button type="button" className="btn" onClick={g.undo} disabled={!g.picks.length || !!g.pending}>
              Undo
            </button>
          </div>
          <label className="risk">
            <span>Play it safe</span>
            <input type="range" min={0} max={2} step={0.1} value={t} onChange={(e) => setSampling({ temperature: Number(e.target.value) })} aria-label="Risk" />
            <span>Take risks</span>
          </label>
          <p className="hint" role="status">
            {g.full
              ? `The sentence is full: this model can only read ${maxTokens} words at once.`
              : picked
                ? `Picked “${wordLabel(picked)}”.`
                : t <= 0
                  ? 'It will always take its top guess.'
                  : 'It picks by chance, so likelier words win more often. The slider sets how often it picks something else than its top guess.'}
          </p>
        </div>
        <section className="card">
          <h2>What comes after “{wordLabel(trace.tokens[last])}”</h2>
          <GuessBars guesses={guesses} highlight={picked ?? undefined} />
        </section>
      </div>
    </Page>
  )
}
