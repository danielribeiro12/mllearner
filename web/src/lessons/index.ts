import type { ComponentType } from 'react'
import AttentionLesson from './attention.mdx'
import GenerateLesson from './generate.mdx'
import ModelLesson from './model.mdx'
import TokenLesson from './token.mdx'

export interface Lesson {
  id: string
  title: string
  Content: ComponentType
}

const LESSONS: Lesson[] = [
  { id: 'model', title: 'The whole model', Content: ModelLesson },
  { id: 'attention', title: 'Tokens reading each other', Content: AttentionLesson },
  { id: 'token', title: 'Watching a prediction form', Content: TokenLesson },
  { id: 'generate', title: 'From probabilities to text', Content: GenerateLesson },
]

export function getLesson(id: string | undefined): Lesson | undefined {
  return LESSONS.find((l) => l.id === id)
}

export { LessonCard } from './LessonCard'
