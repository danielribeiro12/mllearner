import type { ReactNode } from 'react'
import { unitLabel } from './knockouts'
import { useViewStore } from '../store/viewStore'
import './components.css'

/** An on/off switch (HTML) for one knockout unit, wired to the store. */
export function KnockToggle({ unit, children }: { unit: string; children?: ReactNode }) {
  const off = useViewStore((s) => s.knockouts.includes(unit))
  const toggle = useViewStore((s) => s.toggleKnockout)
  return (
    <label className={off ? 'knock-toggle off' : 'knock-toggle'}>
      <button type="button" role="switch" aria-checked={!off} aria-label={unitLabel(unit)} onClick={() => toggle(unit)}>
        <span className="kt-knob" />
      </button>
      {children ?? (off ? `${unitLabel(unit)} is switched off` : `${unitLabel(unit)} is on`)}
    </label>
  )
}
