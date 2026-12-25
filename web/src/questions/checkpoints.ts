/**
 * Quick questions, one per page. Each answer is computed from the real model
 * (mostly on the learner's current sentence), so the questions work for any input.
 */
import { formatNum, formatPct, rowOf, topK, wordLabel } from '../components/display'
import { chanceOf, topGuesses } from '../components/guesses'
import { unitLabel } from '../components/knockouts'
import { forward, nearestWords, sampleNext, type ModelWeights, type Trace } from '../engine'
import { guessStops } from '../pages/guessStops'

export interface CheckpointContext {
  trace: Trace
  weights: ModelWeights
}

export interface Option {
  id: string
  label: string
}

export interface Checkpoint {
  id: string
  question(c: CheckpointContext): string
  options(c: CheckpointContext): Option[]
  answer(c: CheckpointContext): string
  explain(c: CheckpointContext): string
}

const quote = (w: string) => `“${wordLabel(w)}”`
const last = (t: Trace) => t.tokens.length - 1

/** The part the overview question switches off. */
const PART = 'block.1.mlp'
const withAndWithout = ({ trace, weights }: CheckpointContext) => [forward(weights, trace.ids), forward(weights, trace.ids, { knockouts: [PART] })]

const PROBE = 'sat'
const PROBE_OPTIONS = ['cheese', 'sleepy', 'stood']
const likeness = (w: ModelWeights, word: string) =>
  nearestWords(w, w.vocab.indexOf(PROBE), w.vocab.length).find((n) => n.id === w.vocab.indexOf(word))!.score

const HEAD = 'block.0.attn.head.0'
/** The word the attention question is about: the last but one, because the last one's arrows are on screen already. */
const reader = (t: Trace) => Math.max(1, last(t) - 1)
const attentionRow = (t: Trace) => rowOf(t.get(`${HEAD}.weights`).data, t.tokens.length, reader(t))

/** The neuron in block 1 that fires hardest for the word at `position`. */
const loudest = (t: Trace, position: number) => {
  const e = t.get('block.0.mlp.gelu')
  return topK(rowOf(e.data, e.shape[1], position), 1)[0]
}
const neighbours = (t: Trace) => [last(t) - 1, last(t)] as const

const settled = (t: Trace) => {
  const stops = guessStops(t, last(t))
  const answer = topK(stops.at(-1)!.lens, 1)[0]
  return { stops, answer, first: stops.find((s) => topK(s.lens, 1)[0] === answer)! }
}

export const CHECKPOINTS: Checkpoint[] = [
  {
    id: 'knockout-part',
    question: ({ trace, weights }) =>
      `If you switch off only ${unitLabel(PART)}, will the model still say ${quote(topGuesses(forward(weights, trace.ids), 1)[0].word)}?`,
    options: () => [
      { id: 'same', label: 'Yes, the same word' },
      { id: 'changes', label: 'No, a different word' },
    ],
    answer: (c) => {
      const [on, off] = withAndWithout(c)
      return topGuesses(on, 1)[0].word === topGuesses(off, 1)[0].word ? 'same' : 'changes'
    },
    explain: (c) => {
      const [on, off] = withAndWithout(c)
      const [a] = topGuesses(on, 1)
      const [b] = topGuesses(off, 1)
      return a.word === b.word
        ? `${quote(a.word)} goes from ${formatPct(a.p)} to ${formatPct(b.p)} but stays on top. Flip the switch on the map to check.`
        : `${quote(a.word)} goes from ${formatPct(a.p)} to ${formatPct(chanceOf(off, a.word))}, and ${quote(b.word)} takes over. Flip the switch on the map to check.`
    },
  },
  {
    id: 'nearest-word',
    question: () => `Which word has numbers most like “${PROBE}”?`,
    options: () => PROBE_OPTIONS.map((w) => ({ id: w, label: w })),
    answer: ({ weights }) => PROBE_OPTIONS.reduce((a, b) => (likeness(weights, b) > likeness(weights, a) ? b : a)),
    explain: ({ weights }) =>
      `“stood” scores ${formatNum(likeness(weights, 'stood'))}, because both words fit the same spot in a sentence: “the cat sat on”, “the cat stood on”. “cheese” scores ${formatNum(likeness(weights, 'cheese'))}, so they have little in common.`,
  },
  {
    id: 'attention-focus',
    question: ({ trace }) => `In block 1, which word does ${quote(trace.tokens[reader(trace)])} (word ${reader(trace)}) look at most with head 1, the arrows on top?`,
    options: ({ trace }) => trace.tokens.map((tok, i) => ({ id: String(i), label: i === 0 ? wordLabel(tok) : `${wordLabel(tok)} (word ${i})` })),
    answer: ({ trace }) => String(topK(attentionRow(trace), 1)[0]),
    explain: ({ trace }) => {
      const row = attentionRow(trace)
      const [a] = topK(row, 1)
      return `${quote(trace.tokens[a])} gets ${formatPct(row[a])} of its attention. Words can only look back, never ahead. Click ${quote(trace.tokens[reader(trace)])} in block 1’s arrows to check.`
    },
  },
  {
    id: 'same-neuron',
    question: ({ trace }) => {
      const [a, b] = neighbours(trace)
      return `In block 1, does the same neuron fire hardest for ${quote(trace.tokens[a])} and for ${quote(trace.tokens[b])}, the last two words?`
    },
    options: () => [
      { id: 'same', label: 'Yes, the same neuron' },
      { id: 'different', label: 'No, different neurons' },
    ],
    answer: ({ trace }) => {
      const [a, b] = neighbours(trace)
      return loudest(trace, a) === loudest(trace, b) ? 'same' : 'different'
    },
    explain: ({ trace }) => {
      const [a, b] = neighbours(trace)
      const [na, nb] = [loudest(trace, a) + 1, loudest(trace, b) + 1]
      return na === nb
        ? `Neuron ${na} fires hardest for both. Every word goes through the same neurons, and these two share a pattern.`
        : `Neuron ${na} fires hardest for ${quote(trace.tokens[a])} and neuron ${nb} for ${quote(trace.tokens[b])}. Every word goes through the same neurons, but different ones respond.`
    },
  },
  {
    id: 'lens-settle',
    question: ({ trace }) => {
      const { stops, answer } = settled(trace)
      return `The final guess after ${quote(trace.tokens[last(trace)])} is ${quote(trace.vocab[answer])}. At which of the ${stops.length} steps is it first on top?`
    },
    options: ({ trace }) => settled(trace).stops.map((s, i) => ({ id: s.point, label: `${i + 1}. ${s.title}` })),
    answer: ({ trace }) => settled(trace).first.point,
    explain: ({ trace }) => {
      const { stops, answer, first } = settled(trace)
      const start = topK(stops[0].lens, 1)[0]
      return first === stops[0]
        ? `It is the top guess from the very start, at ${formatPct(first.lens[answer])}. The later steps only adjust how sure the model is.`
        : `At “${first.title}” it reaches ${formatPct(first.lens[answer])}. At the start, the top guess was ${quote(trace.vocab[start])}.`
    },
  },
  {
    id: 'greedy',
    question: () => 'With the slider all the way at “Play it safe”, can the model pick a different word if you undo and try again?',
    options: () => [
      { id: 'same', label: 'No, always the same word' },
      { id: 'differs', label: 'Yes, it can change' },
    ],
    answer: ({ trace }) => {
      const pick = (u: number) => sampleNext(trace, { temperature: 0, topK: 0 }, u).chosen
      return pick(0.01) === pick(0.99) ? 'same' : 'differs'
    },
    explain: ({ trace }) => {
      const s = sampleNext(trace, { temperature: 0, topK: 0 }, 0.5)
      return `At that end there is no chance involved: it takes its top guess, ${quote(trace.vocab[s.chosen])}, every time.`
    },
  },
]

export function getCheckpoint(id: string): Checkpoint {
  const c = CHECKPOINTS.find((x) => x.id === id)
  if (!c) throw new Error(`unknown checkpoint ${id}`)
  return c
}
