import { useEffect, useRef, type MouseEvent } from 'react'
import { useLocation } from 'react-router'
import { PAGES, type PageId } from '../pages/routes'
import { useProgress } from '../store/progress'
import { withDetail } from '../store/shareUrl'
import { useZoomTo } from '../zoom/useZoomTo'
import { ShareButton } from './ShareButton'

/** The site's name, the way back to the journey, the pages once they're unlocked, and the share link. */
export function TopBar({ current }: { current: PageId | null }) {
  const { search } = useLocation()
  const zoomTo = useZoomTo()
  const unlocked = useProgress((s) => s.unlocked)
  const nav = useRef<HTMLElement>(null)

  // On a phone the tabs scroll sideways: keep the current one in view.
  useEffect(() => {
    const [el, tab] = [nav.current, nav.current?.querySelector<HTMLElement>('[aria-current]')]
    if (el && tab) el.scrollLeft = tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2
  }, [current])

  return (
    <div className="top-bar">
      <span className="brand">LLM Zoom</span>
      <nav aria-label="Pages" className="tabs" ref={nav}>
        <a
          href="/journey"
          onClick={(e: MouseEvent) => {
            e.preventDefault()
            zoomTo('/journey')
          }}
        >
          Journey
        </a>
        {/* Before that, a shared link shows its page but not the others. */}
        {PAGES.filter((p) => unlocked || p.id === current).map((p) => (
          <a
            key={p.id}
            href={p.path + withDetail(search, null)}
            aria-current={p.id === current ? 'page' : undefined}
            onClick={(e: MouseEvent) => {
              e.preventDefault()
              zoomTo(p.path)
            }}
          >
            {p.tab}
          </a>
        ))}
      </nav>
      <ShareButton />
    </div>
  )
}
