import type { Trace, TraceEvent } from '../../engine'

export interface OpInfo {
  title: string
  what: string
  tex?: string
}

export const OP_INFO: Record<string, OpInfo> = {
  matmul: {
    title: 'Matrix multiply',
    what: 'Each output cell is the dot product of one row of the left matrix with one column of the right matrix: multiply the pairs, then add them up.',
    tex: 'C_{ij} = \\sum_k A_{ik}\\,B_{kj}',
  },
  add: {
    title: 'Add',
    what: 'Adds the inputs cell by cell. When one input is a single row (a bias), that row is added to every row.',
    tex: 'C_{ij} = A_{ij} + B_{ij}',
  },
  scale: {
    title: 'Scale',
    what: 'Multiplies every value by the same number. Attention divides scores by √(head size) so softmax doesn’t saturate.',
    tex: 'y_{ij} = s \\cdot x_{ij}',
  },
  mask: {
    title: 'Causal mask',
    what: 'Replaces every score above the diagonal with −∞ (hatched). After softmax those become exactly 0, so no token can look at a later token.',
    tex: 'y_{ij} = \\begin{cases} x_{ij} & j \\le i \\\\ -\\infty & j > i \\end{cases}',
  },
  softmax: {
    title: 'Softmax',
    what: 'Turns each row into probabilities: exponentiate every value, then divide by the row’s total. Every row then sums to 1.',
    tex: 'y_{ij} = \\frac{e^{x_{ij}}}{\\sum_k e^{x_{ik}}}',
  },
  layernorm: {
    title: 'LayerNorm',
    what: 'Normalizes each row to mean 0 and variance 1, then scales by γ and shifts by β (one learned number per column).',
    tex: 'y = \\frac{x - \\operatorname{mean}(x)}{\\sqrt{\\operatorname{var}(x) + \\varepsilon}} \\cdot \\gamma + \\beta',
  },
  gelu: {
    title: 'GELU',
    what: 'Applies GELU to every value separately: positives pass through almost unchanged, negatives are squashed toward 0.',
    tex: '\\operatorname{GELU}(x) = \\tfrac12 x\\left(1 + \\tanh\\!\\left[\\sqrt{2/\\pi}\\,(x + 0.044715\\,x^3)\\right]\\right)',
  },
  embedding: {
    title: 'Embedding lookup',
    what: 'Copies one row of the table for each id. Hover an output cell to see which table cell it came from.',
  },
  split: {
    title: 'Split into a head',
    what: 'Takes this head’s slice of the columns. Each head only sees its own slice.',
  },
  concat: {
    title: 'Concatenate heads',
    what: 'Places the heads’ outputs side by side, so the next layer can mix them.',
  },
}

export function opTitle(e: TraceEvent): string {
  return OP_INFO[e.op]?.title ?? e.op
}

/** Row and column labels that fit an event's shape: tokens for sequence axes, words for vocabulary axes. */
export function axisLabels(trace: Trace, e: TraceEvent) {
  const T = trace.tokens.length
  const V = trace.vocab.length
  const [rows, cols] = e.shape.length === 1 ? [1, e.shape[0]] : e.shape
  const isParam = e.op === 'param'
  return {
    rowTokens: !isParam && rows === T && e.shape.length === 2 ? trace.tokens : undefined,
    rowLabels: isParam && rows === V ? trace.vocab : undefined,
    colTokens: !isParam && rows === T && cols === T ? trace.tokens : undefined,
    colLabels: cols === V ? trace.vocab : undefined,
  }
}

/** A readable cell size for a grid of this shape. */
export function cellSizeFor(shape: readonly number[], max = 24): number {
  const largest = Math.max(...shape)
  return Math.max(6, Math.min(max, Math.floor(360 / largest)))
}
