import type { MouseEvent } from 'react'
import { useGoTo } from './useGoTo'

/** The site's name, which always leads back to the introduction. */
export function Brand() {
  const goTo = useGoTo()
  return (
    <a
      href="/"
      className="brand"
      aria-label="LLM Zoom, introduction"
      onClick={(e: MouseEvent) => {
        e.preventDefault()
        goTo('/')
      }}
    >
      LLM Zoom
    </a>
  )
}
