import { gsap } from 'gsap'
import { useLayoutEffect, useRef, useState } from 'react'
import { TimelineControls } from '../components/TimelineControls'
import type { Trace } from '../engine'
import type { VizModule } from './types'

interface ModuleHostProps {
  module: VizModule
  trace: Trace
  scope: string
}

/**
 * Renders any VizModule with its timeline and the shared step/play/scrub bar.
 * The timeline starts at its end, so the finished picture shows first;
 * learners replay or scrub back from there.
 */
export function ModuleHost({ module, trace, scope }: ModuleHostProps) {
  const root = useRef<HTMLDivElement>(null)
  const [timeline, setTimeline] = useState<gsap.core.Timeline | null>(null)

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      const tl = module.timeline({ trace, scope, root: el })
      tl.progress(1).pause()
      setTimeline(tl)
    }, el)
    return () => {
      ctx.revert()
      setTimeline(null)
    }
  }, [module, trace, scope])

  return (
    <section className="module-host" aria-label={module.title}>
      <div ref={root}>
        <module.Component trace={trace} scope={scope} />
      </div>
      {timeline && <TimelineControls timeline={timeline} />}
    </section>
  )
}
