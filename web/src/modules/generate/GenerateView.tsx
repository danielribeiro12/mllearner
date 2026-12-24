import { AttentionArcs } from '../../components/AttentionArcs'
import { formatPct } from '../../components/display'
import { TokenChip } from '../../components/TokenChip'
import { usePrefersReducedMotion } from '../../components/usePrefersReducedMotion'
import { sampleNext } from '../../engine'
import { useModelStore } from '../../store/modelStore'
import { useSentenceText, useViewStore } from '../../store/viewStore'
import { Section } from '../shared/Eq'
import type { VizProps } from '../types'
import { DrawBar } from './DrawBar'
import { LoopDiagram } from './LoopDiagram'
import { NextWordBars } from './NextWordBars'
import { useGeneration } from './useGeneration'
import './generate.css'

const TOP_K = [0, 1, 2, 3, 5, 10]

/** Level 0: the model writes one word at a time, and each word is fed back in. */
export function GenerateView({ trace }: VizProps) {
  const text = useSentenceText()
  const { setText, sampling, setSampling, knockouts } = useViewStore()
  const maxTokens = useModelStore((s) => s.weights?.config.block_size ?? 16)
  const reduced = usePrefersReducedMotion()
  const g = useGeneration({ trace, settings: sampling, text, setText, maxTokens, reduced })

  const raw = sampleNext(trace, { temperature: 1, topK: 0 }, 0)
  const adjusted = g.pending ?? sampleNext(trace, sampling, 0)
  const chosen = g.pending ? g.pending.chosen : null
  const last = trace.tokens.length - 1
  const greedy = sampling.temperature <= 0

  return (
    <>
      <Section
        n={1}
        step="loop"
        title="Write one word at a time"
        intro="A GPT model only ever predicts the next word. To write more, pick a word from its probabilities, add it to the text and run the whole model again."
      >
        <LoopDiagram phase={g.pending ? 'pick' : 'predict'} n={trace.tokens.length} run={trace.ids.join(',')} />
        <div className="gen-sentence" aria-live="polite">
          {trace.tokens.map((t, i) => (
            <TokenChip key={i} token={t} position={i} />
          ))}
          {g.pending && (
            <span className="gen-next" key={g.pending.u}>
              {trace.vocab[g.pending.chosen]}
            </span>
          )}
        </div>
        <div className="gen-actions">
          <button type="button" className="primary" onClick={g.pick} disabled={!g.canPick || g.auto}>
            Pick next word
          </button>
          <button type="button" onClick={() => g.setAuto(!g.auto)} disabled={g.full}>
            {g.auto ? 'Stop' : 'Write until “.”'}
          </button>
          <button type="button" onClick={g.undo} disabled={!g.picks.length || !!g.pending}>
            Undo
          </button>
          {g.full && <span className="gen-note">The context is full ({maxTokens} tokens).</span>}
        </div>
        <h3 className="gen-arcs-title">What “{trace.tokens[last]}” looks back at to make this guess</h3>
        <p className="section-intro">
          Attention in block 1, after every word. Each arrow points at a word being read; thicker means it is read more.
        </p>
        <AttentionArcs trace={trace} scope="block.0.attn" selected={last} off={knockouts} />
      </Section>

      <Section
        n={2}
        step="probs"
        title="How adventurous?"
        intro={
          <>
            <b>Temperature</b> divides every score before softmax: below 1 the favourite gets even more likely, above 1
            the odds even out, and 0 always takes the favourite. <b>Top-k</b> throws away all but the k most likely words.
            Faint bars are the model’s own probabilities.
          </>
        }
      >
        <div className="gen-settings">
          <label>
            Temperature <b>{greedy ? '0 (always the favourite)' : sampling.temperature.toFixed(1)}</b>
            <input
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={sampling.temperature}
              onChange={(e) => setSampling({ temperature: Number(e.target.value) })}
            />
          </label>
          <label>
            Top-k{' '}
            <select value={sampling.topK} onChange={(e) => setSampling({ topK: Number(e.target.value) })} disabled={greedy}>
              {TOP_K.map((k) => (
                <option key={k} value={k}>
                  {k === 0 ? 'keep all words' : `keep top ${k}`}
                </option>
              ))}
            </select>
          </label>
        </div>
        <NextWordBars vocab={trace.vocab} raw={raw} adjusted={adjusted} chosen={chosen} />
      </Section>

      <Section
        n={3}
        step="draw"
        title="Roll the dice"
        intro={
          greedy
            ? 'At temperature 0 there is no dice: the most likely word is always picked.'
            : 'Lay the kept probabilities end to end from 0 to 1 and draw a random number u. The word it lands on is the pick, so likely words win often, but not always.'
        }
      >
        <DrawBar sample={adjusted} vocab={trace.vocab} drawing={!!g.pending && !greedy} reduced={reduced} />
        {g.picks.length > 0 && (
          <table className="gen-history">
            <thead>
              <tr>
                <th>Word written</th>
                <th>Its probability</th>
                <th>Draw u</th>
              </tr>
            </thead>
            <tbody>
              {g.picks.map((p, i) => (
                <tr key={i}>
                  <td className="mono">{p.word}</td>
                  <td>{formatPct(p.prob)}</td>
                  <td>{greedy && p.prob === 1 ? '—' : p.u.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
    </>
  )
}
