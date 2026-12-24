import './components.css'

interface KnockSwitchProps {
  x: number
  y: number
  on: boolean
  label: string
  onToggle(): void
  /** For touch screens: drawn larger, with a bigger invisible target around it. */
  large?: boolean
}

/** A small on/off switch drawn inside an SVG, centered on (x, y), for switching a part of the model off. */
export function KnockSwitch({ x, y, on, label, onToggle, large }: KnockSwitchProps) {
  return (
    <g
      className={on ? 'knock-switch' : 'knock-switch off'}
      transform={large ? `translate(${x - 18} ${y - 9.75}) scale(1.5)` : `translate(${x - 12} ${y - 6.5})`}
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
      {large && <rect x={-4} y={-8} width={32} height={29} fill="transparent" />}
      <rect width={24} height={13} rx={6.5} className="ks-track" />
      <circle cx={on ? 17.5 : 6.5} cy={6.5} r={4.5} className="ks-knob" />
    </g>
  )
}
