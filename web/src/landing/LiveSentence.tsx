import { useEffect, useMemo, useState } from 'react'
import { ArcRow } from '../components/ArcRow'
import { usePrefersReducedMotion } from '../components/usePrefersReducedMotion'
import { BOS, encode, forward, UNK, writeSentence, type ModelWeights } from '../engine'

/** Between two words, and before the next sentence starts. */
const WORD_MS = 950
const REST_MS = 3200
const LEAVE_MS = 450
const FIRST = 'the'
/** Longer sentences wouldn't fit on a phone. */
const MAX_WORDS = 7

/** The model writing for real, sentence after sentence, with the arrows of each new word. */
export function LiveSentence({ weights }: { weights: ModelWeights }) {
  const still = usePrefersReducedMotion()
  const [seed, setSeed] = useState(() => Date.now() % 2 ** 32)
  const trace = useMemo(() => forward(weights, encode(writeSentence(weights, FIRST, MAX_WORDS, seed), weights.vocab)), [weights, seed])
  const last = trace.tokens.length - 1
  const [at, setAt] = useState(1)
  const [paused, setPaused] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const shown = still ? last : at

  useEffect(() => {
    if (still || paused) return
    const next = () => {
      if (leaving) {
        setLeaving(false)
        setAt(1)
        setSeed((s) => (s + 1) % 2 ** 32)
      } else if (at < last) setAt(at + 1)
      else setLeaving(true)
    }
    const timer = window.setTimeout(next, leaving ? LEAVE_MS : at < last ? WORD_MS : REST_MS)
    return () => window.clearTimeout(timer)
  }, [still, paused, at, last, leaving])

  const known = weights.vocab.filter((w) => w !== BOS && w !== UNK).length
  return (
    <figure className="live">
      <div className={leaving ? 'live-sentence leaving' : 'live-sentence'}>
        <ArcRow key={seed} trace={trace} heads={[0]} from={1} reader={shown} until={shown} />
      </div>
      <figcaption>
        A real language model that knows {known} words, writing in your browser right now. The arrows show which words it looks back at.
        {!still && (
          <button type="button" className="link" onClick={() => setPaused(!paused)}>
            {paused ? 'Play' : 'Pause'}
          </button>
        )}
      </figcaption>
    </figure>
  )
}
