import { Word } from '../components/Word'
import { useExperiment } from '../pages/experiment'
import { useViewStore } from '../store/viewStore'

/** Picks the word a zoomed-in view is about. The page behind follows. */
export function WordChoice() {
  const { trace, selected } = useExperiment()
  const select = useViewStore((s) => s.setSelectedToken)
  return (
    <div className="words small" role="group" aria-label="Pick a word">
      {trace.tokens.map((t, i) => (
        <Word key={i} token={t} position={i} travels={false} state={i === selected ? 'lit' : undefined} onClick={() => select(i)} />
      ))}
    </div>
  )
}
