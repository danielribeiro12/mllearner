import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { formatNum, formatPct } from '../../components/display'
import { GuessBars } from '../../components/GuessBars'
import { topOf } from '../../components/guesses'
import { usePrefersReducedMotion } from '../../components/usePrefersReducedMotion'
import { BOS, encode, forward, sampleNext, seededRandom, UNK } from '../../engine'
import { guessStops } from '../../pages/guessStops'
import { morph } from '../morph'
import { Word } from '../parts/Word'
import { LAST_THE, rowAt } from '../run'
import type { SceneProps } from '../scene'

const STOP_NAMES = ['Start', 'Attention', 'Neurons', 'Attention', 'Neurons']

/** The word walks through both blocks, and the guess is read at every stop. */
export function AgainScene({ run, onDone }: SceneProps) {
  const [at, setAt] = useState(0)
  const { story } = run
  const stops = guessStops(story, LAST_THE)
  const last = stops.length - 1
  const go = (i: number) => {
    setAt(i)
    if (i === last) onDone()
  }
  return (
    <>
      <div className="j-road" style={{ '--at': at, '--stops': last } as CSSProperties}>
        <span className="j-road-line" />
        <span className="j-road-line walked" />
        <span className="j-road-block" style={{ '--from': 1, '--to': 2 } as CSSProperties}>
          Block 1
        </span>
        <span className="j-road-block" style={{ '--from': 3, '--to': 4 } as CSSProperties}>
          Block 2
        </span>
        <ol>
          {stops.map((s, i) => (
            <li key={s.point} className={i <= at ? 'walked' : undefined} style={{ '--n': i } as CSSProperties}>
              <span className="j-road-dot" />
              {STOP_NAMES[i]}
            </li>
          ))}
        </ol>
        <span className="j-road-word">
          <Word token={story.tokens[LAST_THE]} position={LAST_THE} state="lit" />
        </span>
      </div>
      <div className="j-card">
        <h2>{at === 0 ? 'Its guess before any thinking' : `Its guess after ${STOP_NAMES[at].toLowerCase()} in block ${at < 3 ? 1 : 2}`}</h2>
        <GuessBars guesses={topOf(stops[at].lens, story.vocab, 4)} highlight="cheese" />
      </div>
      <button type="button" className="btn primary" onClick={() => go(at === last ? 0 : at + 1)}>
        {at === last ? 'Walk it again' : 'Go to the next stop'}
      </button>
    </>
  )
}

/** Every word the model knows gets a score, and the likely ones light up. */
export function CloudScene({ run, onDone }: SceneProps) {
  const [matched, setMatched] = useState(false)
  const [pick, setPick] = useState('cheese')
  const { story } = run
  const probs = rowAt(story, 'probs', LAST_THE)
  const scores = rowAt(story, 'unembed', LAST_THE)
  const words = story.vocab.map((word, id) => ({ word, id })).filter(({ word }) => word !== BOS && word !== UNK)
  const max = Math.max(...probs)
  const id = story.vocab.indexOf(pick)
  return (
    <>
      <div className={matched ? 'j-cloud matched' : 'j-cloud'}>
        {words.map(({ word, id: i }, n) => (
          <button key={word} type="button" disabled={!matched} aria-pressed={matched && word === pick} style={{ '--p': Math.sqrt(probs[i] / max), '--i': n } as CSSProperties} onClick={() => setPick(word)}>
            {word}
          </button>
        ))}
      </div>
      {matched ? (
        <p className="j-total" role="status">
          “{pick}” scores {formatNum(scores[id])}, which becomes <b>{formatPct(probs[id])}</b>
        </p>
      ) : (
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            setMatched(true)
            onDone()
          }}
        >
          Match with all {words.length} words
        </button>
      )}
    </>
  )
}

const FIRST = 'the'
const PICK_MS = 700
/** Words to write before the point is made. */
const ENOUGH = 4

/** Guess, add, repeat. */
export function WriteScene({ run, onDone }: SceneProps) {
  const reduced = usePrefersReducedMotion()
  const { weights } = run
  const [text, setText] = useState<readonly string[]>([FIRST])
  const [picked, setPicked] = useState<string | null>(null)
  const random = useRef<(() => number) | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const trace = useMemo(() => forward(weights, encode(text.join(' '), weights.vocab)), [weights, text])
  const over = text.at(-1) === '.' || trace.tokens.length >= weights.config.block_size
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const write = () => {
    random.current ??= seededRandom(Date.now() % 2 ** 32)
    const sample = sampleNext(trace, { temperature: 1, topK: 0 }, random.current())
    const word = trace.vocab[sample.chosen]
    setPicked(word)
    timer.current = window.setTimeout(
      () =>
        morph(() => {
          setPicked(null)
          setText([...text, word])
          if (word === '.' || text.length + 1 >= ENOUGH) onDone()
        }),
      reduced ? 100 : PICK_MS,
    )
  }
  const guesses = topOf(rowAt(trace, 'probs', trace.tokens.length - 1), trace.vocab)
  // A less likely pick can come from far down the list: show it anyway.
  if (picked && !guesses.some((g) => g.word === picked)) guesses.splice(-1, 1, { word: picked, p: rowAt(trace, 'probs', trace.tokens.length - 1)[trace.vocab.indexOf(picked)] })
  return (
    <>
      <div className="j-words written">
        {text.map((t, i) => (
          <Word key={i} token={t} position={i + 1} />
        ))}
        {picked ? <span className="j-blank filled">{picked}</span> : !over && <span className="j-blank">?</span>}
      </div>
      <div className="j-card">
        <h2>{over ? 'The sentence is finished' : picked ? `It picks “${picked}”` : 'Its guesses for the next word'}</h2>
        <GuessBars guesses={guesses} highlight={picked ?? undefined} />
      </div>
      <button type="button" className="btn primary" disabled={picked !== null} aria-busy={picked !== null} onClick={over ? () => morph(() => setText([FIRST])) : write}>
        {over ? 'Write another one' : 'Write the next word'}
      </button>
    </>
  )
}
