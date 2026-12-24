import { gsap } from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { useIsNarrow } from '../components/useIsNarrow'
import { TimelineControls } from '../components/TimelineControls'
import type { Trace } from '../engine'
import type { VizModule } from './types'

interface ModuleHostProps {
  module: VizModule
  trace: Trace
  scope: string
}

/** Let views finish measuring their layout before the timeline is built. */
const BUILD_DELAY_MS = 60

/**
 * Renders any VizModule with its timeline and the shared step/play/scrub bar.
 * The finished picture shows first; the animation plays only when the
 * learner presses play, steps or scrubs.
 */
export function ModuleHost({ module, trace, scope }: ModuleHostProps) {
  // Some views draw themselves differently on a phone, which needs a new timeline.
  const narrow = useIsNarrow()
  const root = useRef<HTMLDivElement>(null)
  const [timeline, setTimeline] = useState<gsap.core.Timeline | null>(null)

  useEffect(() => {
    const el = root.current
    if (!el) return
    let ctx: gsap.Context | null = null
    // Build a moment after mount: some views measure their layout in effects (the block view's skip arc)
    // and their packets must exist before the timeline selects them.
    const timer = window.setTimeout(() => {
      let tl: gsap.core.Timeline | null = null
      ctx = gsap.context(() => {
        tl = module.timeline({ trace, scope, root: el })
      }, el)
      const timeline = tl as gsap.core.Timeline | null
      if (!timeline) return
      timeline.progress(1).pause()
      setTimeline(timeline)
    }, BUILD_DELAY_MS)
    return () => {
      window.clearTimeout(timer)
      ctx?.revert()
      setTimeline(null)
    }
  }, [module, trace, scope, narrow])

  return (
    <section className="module-host" aria-label={module.title}>
      <div ref={root}>
        <module.Component trace={trace} scope={scope} />
      </div>
      {timeline && <TimelineControls timeline={timeline} />}
    </section>
  )
}
