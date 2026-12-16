import { gsap } from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { TimelineControls } from '../components/TimelineControls'
import { usePrefersReducedMotion } from '../components/usePrefersReducedMotion'
import type { Trace } from '../engine'
import type { VizModule } from './types'

interface ModuleHostProps {
  module: VizModule
  trace: Trace
  scope: string
}

/** Let views finish measuring their layout before the timeline is built. */
const BUILD_DELAY_MS = 60
/** Wait after the first render (and the zoom morph) before the data starts flowing. */
const START_DELAY_MS = 450
/** After a change, wait for the learner to stop typing or toggling before replaying. */
const REPLAY_DELAY_MS = 700

/**
 * Renders any VizModule with its timeline and the shared step/play/scrub bar.
 * The timeline plays on its own when the view opens, and again after the
 * trace changes (unless the module opts out), so data visibly flows through.
 * With reduced motion the finished picture shows and nothing plays by itself.
 */
export function ModuleHost({ module, trace, scope }: ModuleHostProps) {
  const root = useRef<HTMLDivElement>(null)
  const [timeline, setTimeline] = useState<gsap.core.Timeline | null>(null)
  const reduced = usePrefersReducedMotion()
  const played = useRef(false)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const first = !played.current
    played.current = true
    let ctx: gsap.Context | null = null
    let playTimer: number | undefined
    // Build a moment after mount: some views measure their layout in effects (the block view's skip arc)
    // and their packets must exist before the timeline selects them.
    const buildTimer = window.setTimeout(() => {
      let tl: gsap.core.Timeline | null = null
      ctx = gsap.context(() => {
        tl = module.timeline({ trace, scope, root: el })
      }, el)
      const timeline = tl as gsap.core.Timeline | null
      if (!timeline) return
      setTimeline(timeline)
      if (reduced || (!first && module.replayOnChange === false)) {
        timeline.progress(1).pause()
        return
      }
      // The first time, hold at the start (nothing has flowed yet); on a change, keep the old picture until replay.
      timeline.progress(first ? 0 : 1).pause()
      playTimer = window.setTimeout(() => timeline.play(0), first ? START_DELAY_MS : REPLAY_DELAY_MS)
    }, BUILD_DELAY_MS)
    return () => {
      window.clearTimeout(buildTimer)
      window.clearTimeout(playTimer)
      ctx?.revert()
      setTimeline(null)
    }
  }, [module, trace, scope, reduced])

  return (
    <section className="module-host" aria-label={module.title}>
      <div ref={root}>
        <module.Component trace={trace} scope={scope} />
      </div>
      {timeline && <TimelineControls timeline={timeline} />}
    </section>
  )
}
