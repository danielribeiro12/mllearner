import type { ComponentType } from 'react'
import AttentionLesson from './attention.mdx'
import BlockLesson from './block.mdx'
import EmbedLesson from './embed.mdx'
import GenerateLesson from './generate.mdx'
import LayerNormLesson from './layernorm.mdx'
import MlpLesson from './mlp.mdx'
import ModelLesson from './model.mdx'
import OutputLesson from './output.mdx'
import TokenLesson from './token.mdx'

export interface Lesson {
  id: string
  title: string
  Content: ComponentType
}

const LESSONS: Lesson[] = [
  { id: 'model', title: 'The whole model', Content: ModelLesson },
  { id: 'embed', title: 'Turning words into numbers', Content: EmbedLesson },
  { id: 'block', title: 'What one transformer block does', Content: BlockLesson },
  { id: 'attention', title: 'Queries, keys and values: tokens reading each other', Content: AttentionLesson },
  { id: 'layernorm', title: 'Keeping the numbers steady', Content: LayerNormLesson },
  { id: 'mlp', title: 'Neurons: each token thinks on its own', Content: MlpLesson },
  { id: 'output', title: 'From a vector to a probability for every word', Content: OutputLesson },
  { id: 'token', title: 'Watching a prediction form', Content: TokenLesson },
  { id: 'generate', title: 'From probabilities to text', Content: GenerateLesson },
]

export function getLesson(id: string | undefined): Lesson | undefined {
  return LESSONS.find((l) => l.id === id)
}

export { LessonCard } from './LessonCard'
