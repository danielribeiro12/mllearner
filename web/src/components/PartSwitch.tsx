import { useViewStore } from '../store/viewStore'
import { unitLabel } from './knockouts'

/** The on/off switch for one part of the model. */
export function PartSwitch({ unit, label }: { unit: string; label?: string }) {
  const off = useViewStore((s) => s.knockouts.includes(unit))
  const toggle = useViewStore((s) => s.toggleKnockout)
  return (
    <button type="button" role="switch" aria-checked={!off} aria-label={label ? undefined : unitLabel(unit)} className="part-switch" onClick={() => toggle(unit)}>
      {label}
      <span className="switch" aria-hidden />
    </button>
  )
}
