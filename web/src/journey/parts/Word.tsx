import type { CSSProperties } from 'react'
import { tokenColor } from '../../components/colors'
import { wordLabel } from '../../components/display'

interface WordProps {
  token: string
  position: number
  onClick?(): void
  /** `lit`: in focus. `picked`: chosen by the learner. `dim`: out of focus. */
  state?: 'lit' | 'picked' | 'dim'
  /** Glides between scenes. Only one word per position on screen may do so. */
  travels?: boolean
  label?: string
}

/** A word of the story. It keeps its color, and glides from scene to scene. */
export function Word({ token, position, onClick, state, travels = true, label }: WordProps) {
  const style = {
    '--token-color': tokenColor(position),
    '--token-tint': tokenColor(position, 'tint'),
    '--i': position,
    viewTransitionName: travels ? `word-${position}` : undefined,
  } as CSSProperties
  const className = `j-word${state ? ` ${state}` : ''}`
  return onClick ? (
    <button type="button" className={className} style={style} onClick={onClick} aria-pressed={state === 'lit' || state === 'picked'} aria-label={label}>
      {wordLabel(token)}
    </button>
  ) : (
    <span className={className} style={style}>
      {wordLabel(token)}
    </span>
  )
}
