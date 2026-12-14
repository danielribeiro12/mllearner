import { gsap } from 'gsap'
import { useLayoutEffect, useRef, useState } from 'react'
import { TimelineControls } from './TimelineControls'

/** A box that moves through three labeled steps. */
export const ThreeSteps = () => {
  const box = useRef<HTMLDivElement>(null)
  const [tl, setTl] = useState<gsap.core.Timeline | null>(null)
  useLayoutEffect(() => {
    const t = gsap.timeline({ paused: true }).addLabel('start')
    t.to(box.current, { x: 120, duration: 0.6 }).addLabel('right')
    t.to(box.current, { y: 40, duration: 0.6 }).addLabel('down')
    t.to(box.current, { backgroundColor: '#d6604d', duration: 0.4 }).addLabel('flash')
    // oxlint-disable-next-line react/set-state-in-effect -- the timeline needs the mounted DOM node
    setTl(t)
    return () => void t.kill()
  }, [])
  return (
    <div style={{ width: 520 }}>
      <div style={{ height: 90 }}>
        <div ref={box} style={{ width: 40, height: 40, background: '#4393c3', borderRadius: 4 }} />
      </div>
      {tl && <TimelineControls timeline={tl} />}
    </div>
  )
}
