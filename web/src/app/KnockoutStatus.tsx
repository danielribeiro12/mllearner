import { formatPct, wordLabel } from '../components/display'
import { chanceOf, topGuesses } from '../components/guesses'
import { unitLabel } from '../components/knockouts'
import { useExperiment } from '../pages/experiment'
import { useViewStore } from '../store/viewStore'

/** What is switched off, and how the next-word guess changed because of it. Nothing while every part is on. */
export function KnockoutStatus() {
  const { trace, baseline } = useExperiment()
  const { knockouts, toggleKnockout, clearKnockouts } = useViewStore()
  if (!knockouts.length) return null
  const [now] = topGuesses(trace, 1)
  const [normal] = topGuesses(baseline, 1)
  const word = `“${wordLabel(normal.word)}”`
  const chance = `${formatPct(normal.p)} to ${formatPct(chanceOf(trace, normal.word))}`
  return (
    <div className="off-status" role="status">
      <b>Switched off:</b>
      {knockouts.map((u) => (
        <button key={u} type="button" className="btn small" onClick={() => toggleKnockout(u)} title="Switch back on">
          {unitLabel(u)} ×
        </button>
      ))}
      <span>
        {now.word === normal.word
          ? `The guess is still ${word}, from ${chance}.`
          : `The guess changes from ${word} to “${wordLabel(now.word)}”. ${word} goes from ${chance}.`}
      </span>
      <button type="button" className="btn small" onClick={clearKnockouts}>
        Switch all on
      </button>
    </div>
  )
}
