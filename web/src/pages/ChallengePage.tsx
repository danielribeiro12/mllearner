import { useMemo, useState } from 'react'
import { AttentionArcs } from '../components/AttentionArcs'
import { formatPct } from '../components/display'
import { GuessBars } from '../components/GuessBars'
import { chanceOf, topGuesses } from '../components/guesses'
import { TokenChip } from '../components/TokenChip'
import { encode, forward } from '../engine'
import { useExperiment } from './experiment'
import { Page, Panel } from './Page'
import { CHALLENGE_TEXT, partName, PARTS } from './puzzle'

/** Switch off one part of a real model and see whether it still says "cheese". */
export function ChallengePage() {
  const { weights } = useExperiment()
  const [off, setOff] = useState<string | null>(null)
  const [tried, setTried] = useState<string[]>([])
  const [reader, setReader] = useState(CHALLENGE_TEXT.split(' ').length)

  // Every outcome is a real forward pass; there are only five, so run them all up front.
  const runs = useMemo(() => {
    const ids = encode(CHALLENGE_TEXT, weights.vocab)
    return new Map([null, ...PARTS.map((p) => p.unit)].map((u) => [u, forward(weights, ids, { knockouts: u ? [u] : [] })]))
  }, [weights])

  const normal = runs.get(null)!
  const trace = runs.get(off)!
  const [{ word: answer, p: before }] = topGuesses(normal)
  const guesses = topGuesses(trace)
  const topWithout = (unit: string) => topGuesses(runs.get(unit)!, 1)[0]
  const survives = (unit: string) => topWithout(unit).word === answer
  const part = PARTS.find((p) => p.unit === off)
  const solved = tried.some((u) => !survives(u))

  const flip = (unit: string) => {
    setOff(off === unit ? null : unit)
    if (!tried.includes(unit)) setTried([...tried, unit])
  }

  return (
    <Page
      id="challenge"
      title={`This tiny AI expects “${answer}”. Can you change its mind?`}
      lead={
        <>
          It’s a real language model, running in your browser. Like ChatGPT, all it does is guess the next word. It has four parts, in
          two rounds called blocks. Switch off one part at a time and it still says “{answer}”, except once.{' '}
          <b>Which one can’t it do without?</b>
        </>
      }
      sentence={false}
    >
      <div className="split">
        <Panel>
          <p className="sentence-line">
            {normal.tokens.slice(1).map((t, i) => (
              <TokenChip key={i} token={t} position={i + 1} />
            ))}
            <span className={guesses[0].word === answer ? 'next-word' : 'next-word changed'}>{guesses[0].word}?</span>
          </p>
          <GuessBars guesses={guesses} highlight={answer} />
        </Panel>
        <div className="part-grid">
          {PARTS.map((p) => (
            <button key={p.unit} type="button" role="switch" aria-checked={off !== p.unit} className="part-card" onClick={() => flip(p.unit)}>
              <span className="part-title">
                {partName(p)}
                <span className="switch" aria-hidden />
              </span>
              <span className="part-does">{p.does}</span>
              {tried.includes(p.unit) && (
                <span className={survives(p.unit) ? 'part-result' : 'part-result changed'}>
                  Without it: {topWithout(p.unit).word} {formatPct(topWithout(p.unit).p)}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="takeaway" role="status">
        {!part && <p>{solved ? 'All four parts are back on.' : 'Make your guess, then switch that part off.'}</p>}
        {part && survives(part.unit) && (
          <p>
            <b>Still “{answer}”.</b> It drops from {formatPct(before)} to {formatPct(chanceOf(trace, answer))}, but it’s still the top
            guess.{!solved && ' Try another part.'}
          </p>
        )}
        {part && !survives(part.unit) && (
          <p>
            <b>That’s the one.</b> “{answer}” falls from {formatPct(before)} to {formatPct(chanceOf(trace, answer))}, and the model
            guesses animals and people instead of food. It can no longer look back and see that a mouse <i>ate</i> something.
          </p>
        )}
      </div>

      {solved && (
        <Panel
          title="What you switched off"
          hint="Each arrow points from a word to one it looks at. Thicker means it looks harder. The model looks in two ways at once, called heads: one is drawn above the words, one below. The last “the” looks mostly at “mouse” and “ate”, which is how the model knows to expect food."
        >
          <AttentionArcs trace={normal} scope="block.0.attn" selected={reader} onSelect={setReader} />
        </Panel>
      )}
    </Page>
  )
}
