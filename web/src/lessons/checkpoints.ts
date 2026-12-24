/**
 * Predict-then-reveal questions. Each answer is read from a real forward pass
 * of the learner's current sentence, so the questions work for any input.
 */
import { formatPct, rowOf, topK } from '../components/display'
import { unitLabel } from '../components/knockouts'
import { forward, sampleNext, type ModelWeights, type Trace } from '../engine'
import { journey } from '../modules/token/journey'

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
  /** Something to do after the reveal, to see it for yourself. */
  tryIt?: { label: string; knockouts?: string[]; to?: string }
}

const lastWord = (t: Trace) => t.tokens[t.tokens.length - 1]
const lastProbs = (t: Trace) => rowOf(t.get('probs').data, t.vocab.length, t.tokens.length - 1)
const quote = (w: string) => `“${w}”`

const HEAD = 'block.0.attn.head.0'

/** The word the attention question is about: the last but one, or the only word there is. */
const reader = (t: Trace) => Math.max(1, t.tokens.length - 2)
const attentionRow = (t: Trace) => rowOf(t.get(`${HEAD}.weights`).data, t.tokens.length, reader(t))

export const CHECKPOINTS: Checkpoint[] = [
  {
    id: 'attention-focus',
    // Not the last word: its arrows are already on screen.
    question: ({ trace }) =>
      `Without clicking it: in block 1, head 1, which token does ${quote(trace.tokens[reader(trace)])} (position ${reader(trace)}) pay the most attention to?`,
    options: ({ trace }) => trace.tokens.map((tok, i) => ({ id: String(i), label: `${tok} (position ${i})` })),
    answer: ({ trace }) => String(topK(attentionRow(trace), 1)[0]),
    explain: ({ trace }) => {
      const row = attentionRow(trace)
      const [a, b] = topK(row, 2)
      const second = b === undefined ? '' : `, then ${quote(trace.tokens[b])} with ${formatPct(row[b])}`
      return `${quote(trace.tokens[a])} at position ${a} gets ${formatPct(row[a])} of its attention${second}. Click ${quote(trace.tokens[reader(trace)])} in block 1’s arrow diagram to see it.`
    },
  },
  {
    id: 'knockout-head',
    question: ({ trace }) =>
      `Switch off ${unitLabel(HEAD)}. Will the model still predict ${quote(trace.vocab[topK(lastProbs(trace), 1)[0]])} after ${quote(lastWord(trace))}?`,
    options: () => [
      { id: 'same', label: 'Yes, the same word stays on top' },
      { id: 'changes', label: 'No, a different word takes over' },
    ],
    answer: ({ trace, weights }) => {
      const normal = forward(weights, trace.ids)
      const off = forward(weights, trace.ids, { knockouts: [HEAD] })
      return topK(lastProbs(normal), 1)[0] === topK(lastProbs(off), 1)[0] ? 'same' : 'changes'
    },
    explain: ({ trace, weights }) => {
      const normal = lastProbs(forward(weights, trace.ids))
      const off = lastProbs(forward(weights, trace.ids, { knockouts: [HEAD] }))
      const [n] = topK(normal, 1)
      const [o] = topK(off, 1)
      const word = (i: number) => quote(trace.vocab[i])
      return n === o
        ? `${word(n)} stays on top: ${formatPct(normal[n])} normally, ${formatPct(off[n])} without the head. This head isn’t what decides this word.`
        : `${word(n)} falls from ${formatPct(normal[n])} to ${formatPct(off[n])} and ${word(o)} takes over with ${formatPct(off[o])}. One head of 8 numbers was carrying the information the guess needed.`
    },
    tryIt: { label: 'Switch the head off', knockouts: [HEAD] },
  },
  {
    id: 'lens-settle',
    question: ({ trace }) => {
      const stops = journey(trace, trace.tokens.length - 1)
      const answer = topK(stops.at(-1)!.lens, 1)[0]
      return `The model ends up predicting ${quote(trace.vocab[answer])}. After which step is that first its top guess?`
    },
    options: ({ trace }) => journey(trace, trace.tokens.length - 1).map((s) => ({ id: s.point, label: `After ${s.title.toLowerCase()}` })),
    answer: ({ trace }) => {
      const stops = journey(trace, trace.tokens.length - 1)
      const answer = topK(stops.at(-1)!.lens, 1)[0]
      return stops.find((s) => topK(s.lens, 1)[0] === answer)!.point
    },
    explain: ({ trace }) => {
      const stops = journey(trace, trace.tokens.length - 1)
      const answer = topK(stops.at(-1)!.lens, 1)[0]
      const first = stops.find((s) => topK(s.lens, 1)[0] === answer)!
      const start = stops[0]
      return `After ${first.title.toLowerCase()} it already gives ${quote(trace.vocab[answer])} ${formatPct(first.lens[answer])}. Straight after the embeddings, the top guess was ${quote(trace.vocab[topK(start.lens, 1)[0]])}.`
    },
  },
  {
    id: 'greedy',
    question: () => 'At temperature 0, if you pick a word, undo, and pick again, do you get the same word?',
    options: () => [
      { id: 'same', label: 'Always the same word' },
      { id: 'differs', label: 'It can be a different word' },
    ],
    answer: ({ trace }) => {
      const greedy = (u: number) => sampleNext(trace, { temperature: 0, topK: 0 }, u).chosen
      return greedy(0.01) === greedy(0.99) ? 'same' : 'differs'
    },
    explain: ({ trace }) => {
      const s = sampleNext(trace, { temperature: 0, topK: 0 }, 0.5)
      return `Temperature 0 skips the dice: the favourite, ${quote(trace.vocab[s.chosen])}, wins every time. That’s why it’s called greedy decoding, and why it can get stuck repeating itself.`
    },
  },
]

export function getCheckpoint(id: string): Checkpoint {
  const c = CHECKPOINTS.find((x) => x.id === id)
  if (!c) throw new Error(`unknown checkpoint ${id}`)
  return c
}
