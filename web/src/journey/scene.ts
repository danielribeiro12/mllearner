import type { ReactNode } from 'react'
import type { Run } from './run'

export interface SceneProps {
  run: Run
  /** The learner has done what the step asks. A note replaces the step's own takeaway. */
  onDone(note?: ReactNode): void
}
