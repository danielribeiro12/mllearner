import { useMemo, useState } from 'react'
import { AttentionArcs } from '../components/AttentionArcs'
import { formatPct } from '../components/display'
import { TokenChip } from '../components/TokenChip'
import { encode, forward, type ModelWeights } from '../engine'
import { useProgress } from '../lessons/progress'
import { paths } from '../modules/routes'
import { useZoomTo } from '../modules/zoom/useZoomTo'
import { useViewStore } from '../store/viewStore'
import { CHALLENGE_PARTS, CHALLENGE_TEXT, chanceOf, topGuesses } from './puzzle'
import './challenge.css'

/** The opening page: switch off one part of a real model and see whether it still says "cheese". */
export function Challenge({ weights }: { weights: ModelWeights }) {
  const [off, setOff] = useState<string | null>(null)
  const [tried, setTried] = useState<string[]>([])
  const [reader, setReader] = useState(CHALLENGE_TEXT.split(' ').length)
  const finishIntro = useProgress((s) => s.finishIntro)
  const { setText, setKnockouts } = useViewStore()
  const zoomTo = useZoomTo()

  // Every outcome is a real forward pass; there are only five, so run them all up front.
  const runs = useMemo(() => {
    const ids = encode(CHALLENGE_TEXT, weights.vocab)
    return new Map([null, ...CHALLENGE_PARTS.map((p) => p.unit)].map((u) => [u, forward(weights, ids, { knockouts: u ? [u] : [] })]))
  }, [weights])

  const normal = runs.get(null)!
  const trace = runs.get(off)!
  const [{ word: answer, p: before }] = topGuesses(normal)
  const guesses = topGuesses(trace)
  const survives = (unit: string) => topGuesses(runs.get(unit)!)[0].word === answer
  const part = CHALLENGE_PARTS.find((p) => p.unit === off)
  const solved = tried.some((u) => !survives(u))

  const flip = (unit: string) => {
    setOff(off === unit ? null : unit)
    if (!tried.includes(unit)) setTried([...tried, unit])
  }
  const leave = (to: string) => {
    finishIntro()
    zoomTo(to)
  }
  const seeAttention = () => {
    setText(CHALLENGE_TEXT)
    setKnockouts([])
    leave(paths.attention(0))
  }

  return (
    <div className="challenge">
      <h1>This tiny AI expects “{answer}”. Can you change its mind?</h1>
      <p className="ch-lead">
        It’s a real language model, running in your browser. Like ChatGPT, all it does is guess the next word. It has four main
        parts. Switch them off one at a time and three make no difference to its answer. <b>Which one can’t it do without?</b>
      </p>

      <div className="ch-stage">
        <section className="ch-guess" aria-label="The model's guess">
          <p className="ch-sentence">
            {normal.tokens.slice(1).map((t, i) => (
              <TokenChip key={i} token={t} position={i + 1} />
            ))}
            <span className={guesses[0].word === answer ? 'ch-next' : 'ch-next changed'}>{guesses[0].word}?</span>
          </p>
          <ol className="ch-bars">
            {guesses.map((g, i) => (
              <li key={i}>
                <span className="ch-word">{g.word}</span>
                <span className="ch-track">
                  <span className={g.word === answer ? 'ch-fill answer' : 'ch-fill'} style={{ width: `${g.p * 100}%` }} />
                </span>
                <span className="ch-pct">{formatPct(g.p)}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="ch-parts" aria-label="Parts of the model">
          {CHALLENGE_PARTS.map((p) => (
            <button key={p.unit} type="button" role="switch" aria-checked={off !== p.unit} className="ch-part" onClick={() => flip(p.unit)}>
              <span className="ch-part-title">
                {p.title}
                <span className="ch-knob" aria-hidden />
              </span>
              <span className="ch-part-does">{p.does}</span>
              {tried.includes(p.unit) && (
                <span className={survives(p.unit) ? 'ch-result' : 'ch-result broke'}>
                  Without it: {topGuesses(runs.get(p.unit)!)[0].word} {formatPct(topGuesses(runs.get(p.unit)!)[0].p)}
                </span>
              )}
            </button>
          ))}
        </section>
      </div>

      <div className="ch-verdict" role="status">
        {!part && !solved && <p>Make your guess, then switch that part off.</p>}
        {part && survives(part.unit) && (
          <p>
            <b>Still “{answer}”.</b> Without {lower(part.title)} it drops from {formatPct(before)} to{' '}
            {formatPct(chanceOf(trace, answer))}, but it’s still the top guess.{!solved && ' Try another part.'}
          </p>
        )}
        {part && !survives(part.unit) && (
          <p>
            <b>That’s the one.</b> “{answer}” falls from {formatPct(before)} to {formatPct(chanceOf(trace, answer))}. The model still
            knows a noun should follow “the”, but it now guesses animals and people instead of food. This is where the last word
            looks back and finds “mouse” and “ate”. That looking back is <b>attention</b>.
          </p>
        )}
        {!part && solved && <p>All four parts are back on.</p>}
      </div>

      <div className="ch-actions">
        {solved && (
          <button type="button" className="primary" onClick={seeAttention}>
            See how attention does it
          </button>
        )}
        <button type="button" onClick={() => leave(paths.model)}>
          {solved ? 'Explore the whole model' : 'Skip to the whole model'}
        </button>
      </div>

      {solved && (
        <section className="ch-arcs">
          <h2>What block 1 attention was doing</h2>
          <p>
            Each arrow points from a word to one it reads, and thicker means it reads more. The last “the” reads mostly from “mouse”
            and “ate”, which is how it knows to expect food. Click another word to see what it reads.
          </p>
          <AttentionArcs trace={normal} scope="block.0.attn" selected={reader} onSelect={setReader} />
        </section>
      )}
    </div>
  )
}

const lower = (s: string) => s[0].toLowerCase() + s.slice(1)
