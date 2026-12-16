import type { ComponentType } from 'react'
import { CHECKPOINTS } from './checkpoints'
import { LessonScope } from './lessonScope'
import { useProgress } from './progress'
import './lessons.css'

/** A short lesson above a view. It can be folded away; the choice is remembered. */
export function LessonCard({ id, title, scope, Content }: { id: string; title: string; scope: string; Content: ComponentType }) {
  const folded = useProgress((s) => s.folded.includes(id))
  const setFolded = useProgress((s) => s.setFolded)
  const answered = useProgress((s) => Object.keys(s.answered).length)
  return (
    <details className="lesson-card" open={!folded} onToggle={(e) => setFolded(id, !e.currentTarget.open)}>
      <summary>
        <span className="lesson-kicker">Lesson</span> {title}
        <span className="lesson-progress">
          {answered} of {CHECKPOINTS.length} checkpoints done
        </span>
      </summary>
      <div className="lesson-body">
        <LessonScope.Provider value={scope}>
          <Content />
        </LessonScope.Provider>
      </div>
    </details>
  )
}
