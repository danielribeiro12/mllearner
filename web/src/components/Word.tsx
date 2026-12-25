import type { CSSProperties } from 'react'
import { tokenColor } from './colors'
import { wordLabel } from './display'

interface WordProps {
  token: string
  /** Its place in the sentence, which decides its color. */
  position: number
  onClick?(): void
  onHover?(over: boolean): void
  /** `lit`: in focus. `picked`: chosen by the learner. `dim`: out of focus. `unseen`: keeps its place, but isn't there yet. */
  state?: 'lit' | 'picked' | 'dim' | 'unseen'
  /** Glides between screens. Only one word per position on screen may do so. */
  travels?: boolean
  label?: string
}

/** A word of a sentence. It keeps its color everywhere, and glides from screen to screen. */
export function Word({ token, position, onClick, onHover, state, travels = true, label }: WordProps) {
  const style = {
    '--token-color': tokenColor(position),
    '--token-tint': tokenColor(position, 'tint'),
    '--i': position,
    viewTransitionName: travels && state !== 'unseen' ? `word-${position}` : undefined,
  } as CSSProperties
  const className = `word${state ? ` ${state}` : ''}`
  return onClick ? (
    <button
      type="button"
      className={className}
      style={style}
      onClick={onClick}
      onPointerEnter={onHover && ((e) => e.pointerType === 'mouse' && onHover(true))}
      onPointerLeave={onHover && (() => onHover(false))}
      aria-pressed={state === 'lit' || state === 'picked'}
      aria-label={label}
    >
      {wordLabel(token)}
    </button>
  ) : (
    <span className={className} style={style}>
      {wordLabel(token)}
    </span>
  )
}
