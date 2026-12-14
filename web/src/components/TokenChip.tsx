import type { CSSProperties } from 'react'
import { tokenColor } from './colors'
import './components.css'

interface TokenChipProps {
  token: string
  /** Position in the sequence; decides the hue. */
  position: number
  /** Fixed height in px, used to line chips up with grid rows. */
  height?: number
  selected?: boolean
  onClick?: () => void
}

/** A token, colored by its position so it is recognizable at every zoom level. */
export function TokenChip({ token, position, height, selected, onClick }: TokenChipProps) {
  const style = {
    '--token-color': tokenColor(position),
    '--token-tint': tokenColor(position, 'tint'),
    ...(height ? { height, lineHeight: `${height - 2}px`, fontSize: Math.min(12, height - 3) } : {}),
  } as CSSProperties
  if (onClick) {
    return (
      <button
        type="button"
        className={selected ? 'token-chip clickable selected' : 'token-chip clickable'}
        style={style}
        aria-pressed={selected}
        title={`Focus on token ${position}: ${token}`}
        onClick={onClick}
      >
        {token}
      </button>
    )
  }
  return (
    <span className="token-chip" style={style} title={`token ${position}: ${token}`}>
      {token}
    </span>
  )
}
