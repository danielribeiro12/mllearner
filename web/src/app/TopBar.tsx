import { useEffect, useRef, type MouseEvent } from 'react'
import { useLocation } from 'react-router'
import { PAGES, type PageId } from '../pages/routes'
import { withDetail } from '../store/shareUrl'
import { useZoomTo } from '../zoom/useZoomTo'
import { ShareButton } from './ShareButton'

/** The site's name, the seven pages in order, and the share link. */
export function TopBar({ current }: { current: PageId | null }) {
  const { search } = useLocation()
  const zoomTo = useZoomTo()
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
        {PAGES.map((p) => (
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
