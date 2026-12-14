import './components.css'

interface KnockSwitchProps {
  x: number
  y: number
  on: boolean
  label: string
  onToggle(): void
}

/** A small on/off switch drawn inside an SVG, centered on (x, y), for switching a part of the model off. */
export function KnockSwitch({ x, y, on, label, onToggle }: KnockSwitchProps) {
  return (
    <g
      className={on ? 'knock-switch' : 'knock-switch off'}
      transform={`translate(${x - 14} ${y - 8})`}
      role="switch"
      aria-checked={on}
      aria-label={`${label}: ${on ? 'on' : 'off'}. Click to switch ${on ? 'off' : 'on'}.`}
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          e.stopPropagation()
          onToggle()
        }
      }}
    >
      <title>{`${on ? 'Switch off' : 'Switch on'} ${label}`}</title>
      <rect width={28} height={16} rx={8} className="ks-track" />
      <circle cx={on ? 20 : 8} cy={8} r={5.5} className="ks-knob" />
    </g>
  )
}
