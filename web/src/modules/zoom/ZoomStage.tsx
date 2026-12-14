import { gsap } from 'gsap'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigationType } from 'react-router'
import { usePrefersReducedMotion } from '../../components/usePrefersReducedMotion'
import { useViewStore } from '../../store/viewStore'
import './zoom.css'

/** False until the first view has mounted, so a fresh page load doesn't animate. */
let appMounted = false

/**
 * Plays the zoom morph when a view mounts: a panel in the clicked box's color
 * grows from the box to the full stage, then the new view fades in. Zooming out
 * (breadcrumbs, back button) eases the view in from slightly larger.
 * Mount one per view, keyed by path.
 */
export function ZoomStage({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null)
  const ghost = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  const navType = useNavigationType()
  // Read once at mount (StrictMode runs effects twice; the store is cleared in between).
  const [origin] = useState(() => useViewStore.getState().zoom)
  const [firstView] = useState(() => !appMounted)

  useLayoutEffect(() => {
    useViewStore.getState().setZoom(null)
    window.scrollTo(0, 0)
    appMounted = true
    const el = stage.current
    if (!el || reduced || (firstView && !origin)) return
    const ctx = gsap.context(() => {
      const rect = origin?.dir === 'in' ? origin.rect : undefined
      if (rect) {
        const box = el.getBoundingClientRect()
        const tl = gsap.timeline()
        tl.fromTo(
          ghost.current,
          { display: 'block', opacity: 1, backgroundColor: origin?.color, x: rect.x - box.left, y: rect.y - box.top, width: rect.width, height: rect.height },
          { x: 0, y: 0, width: box.width, height: Math.min(box.height, window.innerHeight - box.top), duration: 0.5, ease: 'power3.inOut' },
        )
        tl.fromTo(content.current, { opacity: 0 }, { opacity: 1, duration: 0.35 }, '-=0.15')
        tl.to(ghost.current, { opacity: 0, duration: 0.3, display: 'none' }, '<')
      } else if (origin?.dir === 'out' || navType === 'POP') {
        gsap.fromTo(content.current, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out', transformOrigin: '50% 0%' })
      }
    }, el)
    return () => ctx.revert()
  }, [origin, firstView, reduced, navType])

  return (
    <div className="zoom-stage" ref={stage}>
      <div className="zoom-ghost" ref={ghost} aria-hidden />
      <div ref={content}>{children}</div>
    </div>
  )
}
