import { AttentionArcs } from '../components/AttentionArcs'
import { GuessBars } from '../components/GuessBars'
import { wordLabel } from '../components/display'
import { topOf } from '../components/guesses'
import { RiskDetail } from '../details/prediction'
import { usePrefersReducedMotion } from '../components/usePrefersReducedMotion'
import { sampleNext } from '../engine'
import { useViewStore } from '../store/viewStore'
import { useExperiment } from './experiment'
import { Page, Panel } from './Page'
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
      title="Writing is guessing, again and again"
      lead="To write, the model guesses the next word, one is picked, and it starts over with the longer sentence. ChatGPT works the same way, with a far bigger model."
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
      <Panel title={`What comes after “${wordLabel(trace.tokens[last])}”?`} hint="Let the model add one word, or finish the sentence. The slider sets how often it picks something other than its top guess.">
        <div className="write-controls">
          <button type="button" className="btn primary" onClick={g.pick} disabled={!g.canPick || g.auto}>
            Write one word
          </button>
          <button type="button" className="btn" onClick={() => g.setAuto(!g.auto)} disabled={g.full}>
            {g.auto ? 'Stop' : 'Finish the sentence'}
          </button>
          <button type="button" className="btn" onClick={g.undo} disabled={!g.picks.length || !!g.pending}>
            Undo
          </button>
          <label className="risk">
            <span>Play it safe</span>
            <input type="range" min={0} max={2} step={0.1} value={t} onChange={(e) => setSampling({ temperature: Number(e.target.value) })} aria-label="Risk" />
            <span>Take risks</span>
          </label>
        </div>
        <GuessBars guesses={guesses} highlight={picked ?? undefined} />
        <p className="takeaway inline" role="status">
          {g.full
            ? `The sentence is full: this model can only read ${maxTokens} words at once.`
            : picked
              ? `Picked “${wordLabel(picked)}”.`
              : t <= 0
                ? 'It will always take its top guess.'
                : 'It picks by chance, so likelier words win more often.'}
        </p>
      </Panel>
      <Panel title={`What “${wordLabel(trace.tokens[last])}” is looking at`} hint="Attention in block 1, redrawn after every word.">
        <AttentionArcs trace={trace} scope="block.0.attn" selected={last} off={knockouts} />
      </Panel>
    </Page>
  )
}
