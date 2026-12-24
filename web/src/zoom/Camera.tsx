import { gsap } from 'gsap'
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { usePrefersReducedMotion } from '../components/usePrefersReducedMotion'
import { useViewStore } from '../store/viewStore'
import { bestTarget, childAt, isInside, parentAt, smoothstep, type Placement, type Rect, type Shot } from './flight'
import './zoom.css'

interface Layer {
  key: string
  node: ReactNode
}

interface CameraProps {
  /** The view's path; a new path flies the camera to it. */
  viewKey: string
  /** The sticky header: the camera films the window below it. */
  header: RefObject<HTMLElement | null>
  children: ReactNode
}

const FLIGHT_S = 0.95

// The camera decides where the page is scrolled, also on back and forward.
if (typeof history !== 'undefined') history.scrollRestoration = 'manual'

/**
 * One continuous space for every view. Zooming in, the camera flies into the
 * clicked box while the next view grows out of it; zooming out, the view
 * shrinks back into its box in the parent. Both views stay mounted until the
 * flight lands. Views with no box between them cross-fade.
 */
export function Camera({ viewKey, header, children }: CameraProps) {
  const reduced = usePrefersReducedMotion()
  const latest = useRef<Layer>({ key: viewKey, node: children })
  const [shownKey, setShownKey] = useState(viewKey)
  const [leaving, setLeaving] = useState<Layer | null>(null)
  const layerEls = useRef(new Map<string, HTMLDivElement>())
  /** The last view the page was scrolled for, so landing doesn't scroll again. */
  const settled = useRef(viewKey)

  // A new path: keep the last view on screen as the leaving layer.
  if (shownKey !== viewKey) {
    setShownKey(viewKey)
    // eslint-disable-next-line react-hooks/refs -- the last committed view, kept as it was
    setLeaving(reduced ? null : latest.current)
  }

  useLayoutEffect(() => {
    latest.current = { key: viewKey, node: children }
  })

  useLayoutEffect(() => {
    const inEl = layerEls.current.get(viewKey)
    const outEl = leaving ? layerEls.current.get(leaving.key) : undefined
    if (!leaving || !inEl || !outEl) {
      if (settled.current !== viewKey) window.scrollTo({ top: 0, behavior: 'instant' })
      settled.current = viewKey
      return
    }
    settled.current = viewKey
    const clicked = useViewStore.getState().zoom?.rect
    useViewStore.getState().setZoom(null)
    // On a phone the header scrolls away with the page.
    const top = Math.max(0, header.current?.getBoundingClientRect().bottom ?? 0)
    const outContent = outEl.firstElementChild as HTMLElement
    const inContent = inEl.firstElementChild as HTMLElement
    const outRect = outContent.getBoundingClientRect()

    // Which way: into a box of the old view, or back out into one of the new view.
    const zoomIn = Boolean(clicked) || isInside(viewKey, leaving.key)
    const zoomOut = !zoomIn && isInside(leaving.key, viewKey)
    let box: Rect | null = null
    if (zoomIn) box = clicked ? toRect(clicked) : findBox(outContent, viewKey, leaving.key)

    // Freeze the leaving view where it is, in a window below the header.
    Object.assign(outEl.style, { position: 'fixed', top: `${top}px`, left: '0', right: '0', bottom: '0', overflow: 'hidden' })
    Object.assign(outContent.style, { position: 'absolute', top: `${outRect.top - top}px`, left: `${outRect.left}px`, width: `${outRect.width}px` })

    if (zoomOut) {
      const target = findTargetEl(inContent, leaving.key, viewKey)
      if (target) {
        // Scroll the parent so the box the camera lands on sits mid-window.
        const r = target.getBoundingClientRect()
        const mid = top + (window.innerHeight - top) / 2
        window.scrollTo({ top: Math.max(0, window.scrollY + r.top + r.height / 2 - mid), behavior: 'instant' })
        box = toRect(target.getBoundingClientRect())
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }

    const done = () => {
      for (const el of [inEl, inContent]) el.removeAttribute('style')
      setLeaving(null)
    }

    if (!box) {
      // No box links the two views: a quick cross-fade.
      outEl.style.zIndex = '1'
      inEl.style.zIndex = '2'
      const tl = gsap.timeline({ onComplete: done })
      tl.fromTo(inContent, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' })
      tl.to(outContent, { opacity: 0, duration: 0.25 }, 0)
      return () => {
        tl.kill()
        done()
      }
    }

    const inRect = inContent.getBoundingClientRect()
    const windowH = window.innerHeight - top
    // The child is the deeper view; it always flies on top.
    const [child, parent, childRect, parentRect] = zoomIn
      ? [inContent, outContent, inRect, outRect]
      : [outContent, inContent, outRect, inRect]
    const shot: Shot = {
      box,
      frame: { x: childRect.left, y: top, w: childRect.width, h: windowH },
      parent: { x: parentRect.left, y: parentRect.top },
      child: { x: childRect.left, y: childRect.top },
    }
    // The window's band in the child's own coordinates: what the camera ends up showing.
    const bandMid = top + windowH / 2 - childRect.top
    ;(zoomIn ? inEl : outEl).style.zIndex = '2'
    ;(zoomIn ? outEl : inEl).style.zIndex = '1'
    if (!zoomIn) inEl.style.position = 'relative'
    child.classList.add('camera-child')
    const childH = child.offsetHeight

    const cam = { z: zoomIn ? 0 : 1 }
    const render = () => {
      const { z } = cam
      place(parent, parentAt(shot, z))
      const c = childAt(shot, z)
      place(child, c)
      // Show only a band of the child as tall as the box is now, centered on the window's middle,
      // opening to the whole window as the camera lands.
      const boxH = (shot.box.h * (c.scale * shot.frame.w)) / shot.box.w
      const half = (boxH + Math.max(0, windowH - boxH) * smoothstep(0.55, 1, z)) / c.scale / 2
      const clipTop = Math.max(0, bandMid - half)
      const clipBottom = Math.max(0, childH - (bandMid + half))
      child.style.clipPath = `inset(${clipTop}px 0 ${clipBottom}px 0 round ${12 / c.scale}px)`
      child.style.opacity = String(smoothstep(0.2, 0.6, z))
      parent.style.opacity = String(1 - smoothstep(0.75, 1, z))
    }
    render()
    const tween = gsap.to(cam, {
      z: zoomIn ? 1 : 0,
      duration: FLIGHT_S,
      ease: 'power2.inOut',
      onUpdate: render,
      onComplete: () => {
        child.classList.remove('camera-child')
        done()
      },
    })
    return () => {
      tween.kill()
      child.classList.remove('camera-child')
      done()
    }
  }, [leaving, viewKey, header])

  const layers = leaving && leaving.key !== viewKey ? [leaving, { key: viewKey, node: children }] : [{ key: viewKey, node: children }]
  return (
    <div className={leaving ? 'camera flying' : 'camera'}>
      {layers.map((l) => (
        <div
          key={l.key}
          className="camera-layer"
          ref={(el) => {
            if (el) layerEls.current.set(l.key, el)
            else layerEls.current.delete(l.key)
          }}
        >
          <div className="camera-content">{l.node}</div>
        </div>
      ))}
    </div>
  )
}

function place(el: HTMLElement, p: Placement) {
  el.style.transformOrigin = '0 0'
  el.style.transform = `translate(${p.x}px, ${p.y}px) scale(${p.scale})`
}

function toRect(r: { x: number; y: number; width: number; height: number }): Rect {
  return { x: r.x, y: r.y, w: r.width, h: r.height }
}

/** The zoom target in `root` that leads from `from` toward `path`. */
function findTargetEl(root: Element, path: string, from: string): Element | null {
  const els = [...root.querySelectorAll<HTMLElement | SVGElement>('[data-zoom-to]')].filter((el) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  })
  const best = bestTarget(
    els.map((el) => el.dataset.zoomTo ?? ''),
    path,
    from,
  )
  return best === null ? null : (els.find((el) => el.dataset.zoomTo === best) ?? null)
}

function findBox(root: Element, path: string, from: string): Rect | null {
  const el = findTargetEl(root, path, from)
  return el ? toRect(el.getBoundingClientRect()) : null
}
