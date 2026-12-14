import { gsap } from 'gsap'
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'
import './components.css'

/** Time slack when comparing the playhead with label times. */
const EPS = 1e-3
/** With reduced motion, "play" jumps one step per interval instead of animating. */
const REDUCED_STEP_MS = 900

/**
 * Step / play / scrub controls for any labeled GSAP timeline. Each label marks
 * the state after one step. With prefers-reduced-motion every change is an
 * instant seek.
 */
export function TimelineControls({ timeline }: { timeline: gsap.core.Timeline }) {
  const reduced = usePrefersReducedMotion()
  const [time, setTime] = useState(() => timeline.time())
  const [playing, setPlaying] = useState(false)
  // Where an in-flight step is heading, so rapid clicks step from there, not from mid-tween.
  const [target, setTarget] = useState<number | null>(null)
  const tween = useRef<gsap.core.Tween | null>(null)
  const timer = useRef<number | null>(null)
  const labels = useMemo(
    () => Object.entries(timeline.labels).sort((a, b) => a[1] - b[1]).map(([name, at]) => ({ name, at })),
    [timeline],
  )
  const duration = timeline.duration()

  useEffect(() => {
    const tick = () => {
      setTime(timeline.time())
      setPlaying(timeline.isActive() || (tween.current?.isActive() ?? false) || timer.current !== null)
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [timeline])

  const stop = useCallback(() => {
    tween.current?.kill()
    tween.current = null
    if (timer.current !== null) window.clearInterval(timer.current)
    timer.current = null
    setTarget(null)
    timeline.pause()
  }, [timeline])
  useEffect(() => stop, [stop])

  const goTo = useCallback(
    (label: string) => {
      stop()
      if (reduced) {
        timeline.seek(label)
        return
      }
      setTarget(timeline.labels[label])
      tween.current = timeline.tweenTo(label, { onComplete: () => setTarget(null) })
    },
    [reduced, stop, timeline],
  )

  const at = target ?? time
  const current = labels.findLastIndex((l) => l.at <= at + EPS)
  const next = labels.find((l) => l.at > at + EPS)
  const prev = labels.findLast((l) => l.at < at - EPS)

  const play = () => {
    stop()
    if (timeline.progress() >= 1) timeline.seek(0)
    if (!reduced) {
      timeline.play()
      return
    }
    timer.current = window.setInterval(() => {
      const upcoming = labels.find((l) => l.at > timeline.time() + EPS)
      if (upcoming) timeline.seek(upcoming.name)
      else stop()
    }, REDUCED_STEP_MS)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' && next) goTo(next.name)
    else if (e.key === 'ArrowLeft' && prev) goTo(prev.name)
    else return
    e.preventDefault()
  }

  return (
    <div className="timeline-controls" role="group" aria-label="Animation controls" onKeyDown={onKeyDown}>
      <button type="button" onClick={() => prev && goTo(prev.name)} disabled={!prev} aria-label="Previous step">
        ⏮
      </button>
      <button type="button" onClick={playing ? stop : play} aria-label={playing ? 'Pause' : 'Play'}>
        {playing ? '⏸' : '▶'}
      </button>
      <button type="button" onClick={() => next && goTo(next.name)} disabled={!next} aria-label="Next step">
        ⏭
      </button>
      <input
        type="range"
        min={0}
        max={duration}
        step={0.01}
        value={Math.min(time, duration)}
        onChange={(e) => {
          stop()
          timeline.seek(Number(e.target.value))
        }}
        aria-label="Scrub animation"
        aria-valuetext={current >= 0 ? labels[current].name : 'start'}
      />
      <span className="timeline-step" aria-live="polite">
        Step {Math.max(current, 0)} / {Math.max(labels.length - 1, 0)}
        {current >= 0 && `: ${labels[current].name}`}
      </span>
    </div>
  )
}
