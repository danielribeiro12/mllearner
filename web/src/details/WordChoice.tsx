import { TokenChip } from '../components/TokenChip'
import { useExperiment } from '../pages/experiment'
import { useViewStore } from '../store/viewStore'

/** Picks the word a zoomed-in view is about. The page behind follows. */
export function WordChoice() {
  const { trace, selected } = useExperiment()
  const select = useViewStore((s) => s.setSelectedToken)
  return (
    <div className="token-row choice" role="group" aria-label="Pick a word">
      {trace.tokens.map((t, i) => (
        <TokenChip key={i} token={t} position={i} selected={i === selected} onClick={() => select(i)} />
      ))}
    </div>
  )
}
