import { useContext } from 'react'
import { useTraceContext } from '../components/traceContext'
import { FACTS } from './facts'
import { LessonScope } from './lessonScope'

/** A sentence in a lesson filled in with real numbers from the current sentence. */
export function Live({ fact }: { fact: string }) {
  const trace = useTraceContext()
  const scope = useContext(LessonScope)
  const f = FACTS[fact]
  if (!trace || !f) return null
  return (
    <p className="live-fact">
      <span className="live-badge">Your sentence</span> {f(trace, scope)}
    </p>
  )
}
