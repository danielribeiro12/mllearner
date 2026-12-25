import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { morph } from '../app/morph'
import { sampleNext, seededRandom, type Sample, type SampleSettings, type Trace } from '../engine'

export interface Pick {
  word: string
  /** Its probability under the settings at the time. */
  prob: number
  /** The random draw that picked it. */
  u: number
  before: string
  after: string
}

interface Options {
  trace: Trace
  settings: SampleSettings
  text: string
  setText(text: string): void
  maxTokens: number
  reduced: boolean
}

const append = (text: string, word: string) => `${text.trimEnd()} ${word}`.trim()
const STOP = '.'

/**
 * The generate loop: draw u, let the engine pick a token, then append it to the
 * sentence (which reruns the model). Picks are kept while the sentence is the
 * one they produced; typing something else starts a fresh history.
 */
export function useGeneration({ trace, settings, text, setText, maxTokens, reduced }: Options) {
  const [history, setHistory] = useState<Pick[]>([])
  const [pending, setPending] = useState<Sample | null>(null)
  const [auto, setAuto] = useState(false)
  const [random] = useState(() => seededRandom(Date.now() % 2 ** 32))
  const appendTimer = useRef<number | undefined>(undefined)
  const autoTimer = useRef<number | undefined>(undefined)

  const picks = useMemo(() => (history.at(-1)?.after === text ? history : []), [history, text])
  const full = trace.tokens.length >= maxTokens
  const canPick = !pending && !full

  const pick = useCallback(() => {
    if (!canPick) return
    const sample = sampleNext(trace, settings, random())
    const word = trace.vocab[sample.chosen]
    const after = append(text, word)
    setPending(sample)
    appendTimer.current = window.setTimeout(
      () => {
        morph(
          () => {
            setHistory([...picks, { word, prob: sample.probs[sample.chosen], u: sample.u, before: text, after }])
            setText(after)
            setPending(null)
            if (word === STOP) setAuto(false)
          },
          { wordsOnly: true },
        )
      },
      reduced ? 200 : 900,
    )
  }, [canPick, trace, settings, random, text, picks, setText, reduced])

  useEffect(() => {
    if (!auto || !canPick) return
    autoTimer.current = window.setTimeout(pick, reduced ? 100 : 450)
    return () => window.clearTimeout(autoTimer.current)
  }, [auto, canPick, pick, reduced])

  useEffect(() => () => window.clearTimeout(appendTimer.current), [])

  const undo = () => {
    const last = picks.at(-1)
    if (!last || pending) return
    morph(
      () => {
        setAuto(false)
        setHistory(picks.slice(0, -1))
        setText(last.before)
      },
      { wordsOnly: true },
    )
  }

  return { picks, pending, full, canPick, pick, undo, auto: auto && !full, setAuto }
}
