import type { Kind } from '../../components/colors'
import { paths } from '../routes'

/** A clickable part of the architecture diagram. */
export interface Part {
  id: string
  kind: Kind
  title: string
  sub: string
  to: string
  /** The trace event shown as this part's output. */
  tensor: string
  blurb: string
  /** Timeline step at which the forward pass reaches this part. */
  flow: string
}

export function modelParts(nLayer: number) {
  const block = (b: number) => ({
    card: {
      id: `block-${b}`, kind: 'block', title: `Transformer block ${b + 1}`, sub: 'attention + feed-forward',
      to: paths.block(b), tensor: `block.${b}.mlp.residual`, flow: `block-${b}-attn`,
      blurb: 'One transformer block. Attention lets each token gather information from earlier tokens; the feed-forward network then processes each token on its own. Both add their result back onto the residual stream.',
    },
    normAttn: {
      id: `block-${b}-norm-attn`, kind: 'norm', title: 'LayerNorm', sub: '', to: paths.norm(b, 'attn'),
      tensor: `block.${b}.attn.norm`, flow: `block-${b}-attn`,
      blurb: 'Rescales each token’s row to mean 0 and variance 1, then applies a learned scale and shift. Keeps the numbers going into attention well behaved.',
    },
    attn: {
      id: `block-${b}-attn`, kind: 'attn', title: 'Multi-head attention', sub: '2 heads × 8 dims', to: paths.attention(b),
      tensor: `block.${b}.attn.proj`, flow: `block-${b}-attn`,
      blurb: 'Each token makes a query, compares it with the keys of itself and every earlier token, and takes a weighted mix of their values. Two heads do this in parallel and their results are combined.',
    },
    normMlp: {
      id: `block-${b}-norm-mlp`, kind: 'norm', title: 'LayerNorm', sub: '', to: paths.norm(b, 'mlp'),
      tensor: `block.${b}.mlp.norm`, flow: `block-${b}-ffn`,
      blurb: 'Normalizes each token’s row again before the feed-forward network.',
    },
    ffn: {
      id: `block-${b}-ffn`, kind: 'ffn', title: 'Feed-forward network', sub: '16 → 64 → 16, GELU', to: paths.mlp(b),
      tensor: `block.${b}.mlp.down`, flow: `block-${b}-ffn`,
      blurb: 'A small neural network applied to every token separately: expand 16 numbers to 64, apply GELU, and project back to 16.',
    },
  } satisfies Record<string, Part>)

  return {
    tokens: {
      id: 'tokens', kind: 'embed', title: 'Tokenized text', sub: '', to: paths.embed, tensor: 'embed.tok', flow: 'input',
      blurb: 'The input sentence split into word tokens. Each token is an id into a vocabulary of 56 words.',
    },
    tokEmb: {
      id: 'tok-emb', kind: 'embed', title: 'Token embedding', sub: 'look up 56 × 16 table', to: paths.embed, tensor: 'embed.tok', flow: 'embed',
      blurb: 'Each token id selects a learned row of 16 numbers: the word’s vector.',
    },
    posEmb: {
      id: 'pos-emb', kind: 'embed', title: 'Positional embedding', sub: 'look up 16 × 16 table', to: paths.embed, tensor: 'embed.pos', flow: 'embed',
      blurb: 'Each position (0, 1, 2, …) selects a learned row too, so the model can tell word order apart.',
    },
    embSum: {
      id: 'emb-sum', kind: 'embed', title: 'Token + position', sub: '', to: paths.embed, tensor: 'embed.out', flow: 'embed',
      blurb: 'Adding the two rows gives each token’s starting vector: the first value of the residual stream.',
    },
    blocks: Array.from({ length: nLayer }, (_, b) => block(b)),
    finalNorm: {
      id: 'final-norm', kind: 'norm', title: 'Final LayerNorm', sub: '', to: paths.finalNorm, tensor: 'final.norm', flow: 'final',
      blurb: 'One last normalization of the residual stream before the output layer.',
    },
    output: {
      id: 'output', kind: 'out', title: 'Output layer', sub: 'unembedding 16 → 56', to: paths.output, tensor: 'unembed', flow: 'output',
      blurb: 'Multiplies each token’s row by a 16 × 56 matrix: one score (logit) for every word in the vocabulary.',
    },
    predict: {
      id: 'predict', kind: 'out', title: 'Next-token prediction', sub: 'softmax', to: paths.output, tensor: 'probs', flow: 'predict',
      blurb: 'Softmax turns the last token’s scores into probabilities. The model’s guess for the next word is the most likely one.',
    },
  } satisfies Record<string, Part | ReturnType<typeof block>[]>
}

/** Number of transformer blocks in a trace. */
export function layerCount(eventIds: Iterable<string>): number {
  let n = 0
  for (const id of eventIds) {
    const m = /^block\.(\d+)\.mlp\.residual$/.exec(id)
    if (m) n = Math.max(n, Number(m[1]) + 1)
  }
  return n
}

/** Steps of the forward pass, bottom to top. */
export function flowSteps(nLayer: number): string[] {
  const steps = ['input', 'embed']
  for (let b = 0; b < nLayer; b++) steps.push(`block-${b}-attn`, `block-${b}-ffn`)
  return [...steps, 'final', 'output', 'predict']
}
