import { useEffect, useState } from 'react'

interface StepperProps {
  count: number
  step: number
  onStep(step: number): void
}

const STEP_MS = 1800

/** Back, play or pause, next: the one way to walk through steps on the site. */
export function Stepper({ count, step, onStep }: StepperProps) {
  const [playing, setPlaying] = useState(false)
  const atEnd = step >= count - 1
  const running = playing && !atEnd

  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => onStep(step + 1), STEP_MS)
    return () => window.clearTimeout(timer)
  }, [running, step, onStep])

  const go = (s: number) => {
    setPlaying(false)
    onStep(s)
  }
  return (
    <div className="stepper" role="group" aria-label="Steps">
      <button type="button" className="btn" onClick={() => go(step - 1)} disabled={step <= 0}>
        Back
      </button>
      <button
        type="button"
        className="btn primary"
        onClick={() => {
          if (atEnd) onStep(0)
          setPlaying(!running)
        }}
      >
        {running ? 'Pause' : atEnd ? 'Play again' : 'Play'}
      </button>
      <button type="button" className="btn" onClick={() => go(step + 1)} disabled={atEnd}>
        Next step
      </button>
      <span className="stepper-count">
        {step + 1} of {count}
      </span>
    </div>
  )
}
