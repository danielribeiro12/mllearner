import type { CSSProperties } from 'react'
import { BOS } from '../engine'
import { tokenColor } from './colors'
import { wordLabel } from './display'

interface TokenChipProps {
  token: string
  /** Position in the sequence; decides the hue. */
  position: number
  selected?: boolean
  onClick?: () => void
}

/** A token, colored by its position so it is recognizable at every zoom level. */
export function TokenChip({ token, position, selected, onClick }: TokenChipProps) {
  const style = {
    '--token-color': tokenColor(position),
    '--token-tint': tokenColor(position, 'tint'),
  } as CSSProperties
  if (onClick) {
    return (
      <button
        type="button"
        className={selected ? 'token-chip clickable selected' : 'token-chip clickable'}
        style={style}
        aria-pressed={selected}
        title={token === BOS ? 'Marks where the text begins' : `Pick “${wordLabel(token)}”`}
        onClick={onClick}
      >
        {wordLabel(token)}
      </button>
    )
  }
  return (
    <span className="token-chip" style={style}>
      {wordLabel(token)}
    </span>
  )
}
