/** The opening puzzle: one sentence, four parts to switch off, and exactly one that changes the model's mind. */
export const CHALLENGE_TEXT = 'the mouse ate the'

export interface ModelPart {
  unit: string
  /** 0-based. */
  block: number
  page: 'attention' | 'neurons'
  title: string
  does: string
}

/** The model's four main parts, in the order a sentence passes through them. */
export const PARTS: readonly ModelPart[] = [
  { unit: 'block.0.attn', block: 0, page: 'attention', title: 'Attention', does: 'Each word looks back at earlier words.' },
  { unit: 'block.0.mlp', block: 0, page: 'neurons', title: 'Neurons', does: 'Each word is worked on by itself.' },
  { unit: 'block.1.attn', block: 1, page: 'attention', title: 'Attention', does: 'Words look back again, knowing more.' },
  { unit: 'block.1.mlp', block: 1, page: 'neurons', title: 'Neurons', does: 'A last round of work before the guess.' },
]

export const partName = (p: ModelPart) => `Block ${p.block + 1} ${p.title.toLowerCase()}`
