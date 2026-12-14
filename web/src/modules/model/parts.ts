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
  /** Timeline step at which the forward pass reaches this part. */
  flow: string
}

export function modelParts(nLayer: number) {
  const block = (b: number) => ({
    card: {
      id: `block-${b}`, kind: 'block', title: `Transformer block ${b + 1}`, sub: 'attention + feed-forward',
      to: paths.block(b), tensor: `block.${b}.mlp.residual`, flow: `block-${b}-attn`,
    },
    normAttn: {
      id: `block-${b}-norm-attn`, kind: 'norm', title: 'LayerNorm', sub: '', to: paths.norm(b, 'attn'),
      tensor: `block.${b}.attn.norm`, flow: `block-${b}-attn`,
    },
    attn: {
      id: `block-${b}-attn`, kind: 'attn', title: 'Multi-head attention', sub: '2 heads × 8 dims', to: paths.attention(b),
      tensor: `block.${b}.attn.proj`, flow: `block-${b}-attn`,
    },
    normMlp: {
      id: `block-${b}-norm-mlp`, kind: 'norm', title: 'LayerNorm', sub: '', to: paths.norm(b, 'mlp'),
      tensor: `block.${b}.mlp.norm`, flow: `block-${b}-ffn`,
    },
    ffn: {
      id: `block-${b}-ffn`, kind: 'ffn', title: 'Feed-forward network', sub: '16 → 64 → 16, GELU', to: paths.mlp(b),
      tensor: `block.${b}.mlp.down`, flow: `block-${b}-ffn`,
    },
  } satisfies Record<string, Part>)

  return {
    tokens: {
      id: 'tokens', kind: 'embed', title: 'Tokenized text', sub: '', to: paths.embed, tensor: 'embed.tok', flow: 'input',
    },
    tokEmb: {
      id: 'tok-emb', kind: 'embed', title: 'Token embedding', sub: 'look up 56 × 16 table', to: paths.embed, tensor: 'embed.tok', flow: 'embed',
    },
    posEmb: {
      id: 'pos-emb', kind: 'embed', title: 'Positional embedding', sub: 'look up 16 × 16 table', to: paths.embed, tensor: 'embed.pos', flow: 'embed',
    },
    embSum: {
      id: 'emb-sum', kind: 'embed', title: 'Token + position', sub: '', to: paths.embed, tensor: 'embed.out', flow: 'embed',
    },
    blocks: Array.from({ length: nLayer }, (_, b) => block(b)),
    finalNorm: {
      id: 'final-norm', kind: 'norm', title: 'Final LayerNorm', sub: '', to: paths.finalNorm, tensor: 'final.norm', flow: 'final',
    },
    output: {
      id: 'output', kind: 'out', title: 'Output layer', sub: 'unembedding 16 → 56', to: paths.output, tensor: 'unembed', flow: 'output',
    },
    predict: {
      id: 'predict', kind: 'out', title: 'Next-token prediction', sub: 'softmax', to: paths.generate, tensor: 'probs', flow: 'predict',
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
