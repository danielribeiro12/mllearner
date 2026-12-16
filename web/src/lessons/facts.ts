/**
 * Live facts for lessons: one sentence each, filled in with real values from
 * the learner's current sentence. They only read and order traced values.
 */
import { formatPct, rowOf, topK } from '../components/display'
import type { Trace } from '../engine'

const q = (w: string) => `“${w}”`
const num = (x: number) => (x < 0 ? `−${Math.abs(x).toFixed(2)}` : x.toFixed(2))
const last = (t: Trace) => t.tokens.length - 1
const row = (t: Trace, id: string, r: number) => {
  const e = t.get(id)
  const cols = e.shape[e.shape.length - 1]
  return rowOf(e.data, cols, r)
}
/** The block a view belongs to ("block.1.attn" → "block.1"), or block 1 for views outside the blocks. */
const blockOf = (scope: string) => /^block\.\d+/.exec(scope)?.[0] ?? 'block.0'
const blockName = (b: string) => `block ${Number(b.split('.')[1]) + 1}`

export const FACTS: Record<string, (t: Trace, scope: string) => string> = {
  'model-predict': (t) => {
    const p = row(t, 'probs', last(t))
    const [a, b] = topK(p, 2)
    return `Right now the model reads ${q(t.tokens.slice(1).join(' ') || t.tokens[0])} and gives ${q(t.vocab[a])} ${formatPct(p[a])}, then ${q(t.vocab[b])} ${formatPct(p[b])}.`
  },

  'embed-row': (t) => {
    const i = last(t)
    const v = row(t, 'embed.tok', i)
    return `In your sentence, ${q(t.tokens[i])} is word number ${t.ids[i]} of ${t.vocab.length} in the vocabulary, so its vector is row ${t.ids[i]} of the table: [${[...v.slice(0, 4)].map(num).join(', ')}, …], 16 numbers in all.`
  },

  'block-edits': (t, scope) => {
    const i = last(t)
    const b = blockOf(scope)
    const n = Number(b.split('.')[1])
    const a = t.get(`${b}.attn.edit_size`).data[i]
    const m = t.get(`${b}.mlp.edit_size`).data[i]
    const s = t.get(n === 0 ? 'embed.stream_size' : `block.${n - 1}.mlp.stream_size`).data[i]
    return `For ${q(t.tokens[i])} in ${blockName(b)}: the vector arrives with length ${num(s)}; attention adds an edit of length ${num(a)} and the feed-forward network one of length ${num(m)}. The edits are added on, never replacing the vector.`
  },

  'attn-shapes': (t, scope) => {
    const b = blockOf(scope)
    const [T, d] = t.get(`${b}.attn.q`).shape
    const dh = t.get(`${b}.attn.head.0.q`).shape[1]
    return `Your sentence has ${T} tokens, so Q, K and V are each ${T} × ${d}: one row per token. Each head gets ${dh} of the ${d} columns.`
  },

  'attn-match': (t, scope) => {
    const blk = blockOf(scope)
    const HEAD = `${blk}.attn.head`
    const i = last(t)
    if (i === 0) return `Your sentence has one token, so it can only attend to itself. Type a longer sentence to see a choice being made.`
    const w = row(t, `${HEAD}.0.weights`, i)
    const s = row(t, `${HEAD}.0.scaled`, i)
    const [a, b] = topK(w, 2)
    return `In ${blockName(blk)}, head 1, the query of ${q(t.tokens[i])} matches the key of ${q(t.tokens[a])} (position ${a}) best: score ${num(s[a])} after scaling, against ${num(s[b])} for ${q(t.tokens[b])}. Softmax turns that gap into ${formatPct(w[a])} versus ${formatPct(w[b])}, so its output is mostly the value of ${q(t.tokens[a])}.`
  },

  'attn-heads': (t, scope) => {
    const b = blockOf(scope)
    const HEAD = `${b}.attn.head`
    const i = last(t)
    const [h0] = topK(row(t, `${HEAD}.0.weights`, i), 1)
    const [h1] = topK(row(t, `${HEAD}.1.weights`, i), 1)
    return h0 === h1
      ? `For ${q(t.tokens[i])}, both heads of ${blockName(b)} look hardest at ${q(t.tokens[h0])}, but they read different slices of it.`
      : `For ${q(t.tokens[i])}, head 1 of ${blockName(b)} looks hardest at ${q(t.tokens[h0])} while head 2 looks at ${q(t.tokens[h1])}: two questions asked at once.`
  },

  'mlp-units': (t, scope) => {
    const b = blockOf(scope)
    const i = last(t)
    const up = row(t, `${b}.mlp.up`, i)
    const g = row(t, `${b}.mlp.gelu`, i)
    const [hi] = topK(up, 1)
    const [lo] = topK(up.map((x) => -x), 1)
    return `For ${q(t.tokens[i])} in ${blockName(b)}, hidden unit ${hi} fires hardest: ${num(up[hi])} before GELU, ${num(g[hi])} after. Unit ${lo} is the most negative: ${num(up[lo])} before, squashed to ${num(g[lo])} after.`
  },

  'norm-range': (t, scope) => {
    const i = last(t)
    const norm = scope.endsWith('norm') ? scope : 'block.0.attn.norm'
    const before = row(t, t.get(norm).inputs[0], i)
    const after = row(t, norm, i)
    const span = (v: Float32Array) => {
      const [hi] = topK(v, 1)
      const [lo] = topK(v.map((x) => -x), 1)
      return `${num(v[lo])} to ${num(v[hi])}`
    }
    return `For ${q(t.tokens[i])}, the vector going into this LayerNorm runs from ${span(before)}. After it, the vector runs from ${span(after)}.`
  },

  'output-top': (t) => {
    const i = last(t)
    const l = row(t, 'unembed', i)
    const p = row(t, 'probs', i)
    const top = topK(p, 3)
    return `After ${q(t.tokens[i])}: ${top.map((w) => `${q(t.vocab[w])} scores ${num(l[w])} → ${formatPct(p[w])}`).join(', ')}. The other ${t.vocab.length - 3} words share the rest.`
  },
}
