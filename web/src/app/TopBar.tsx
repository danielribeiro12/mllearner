import { useEffect, useRef, type MouseEvent } from 'react'
import { useLocation } from 'react-router'
import { PAGES, type PageId } from '../pages/routes'
import { useProgress } from '../store/progress'
import { withDetail } from '../store/shareUrl'
import { Brand } from './Brand'
import { ShareButton } from './ShareButton'
import { useGoTo } from './useGoTo'

/** The site's name, the way back to the journey, the pages once they're unlocked, and the share link. */
export function TopBar({ current }: { current: PageId | null }) {
  const { search } = useLocation()
  const goTo = useGoTo()
  const unlocked = useProgress((s) => s.unlocked)
  const nav = useRef<HTMLElement>(null)

  // On a phone the tabs scroll sideways: keep the current one in view.
  useEffect(() => {
    const [el, tab] = [nav.current, nav.current?.querySelector<HTMLElement>('[aria-current]')]
    if (el && tab) el.scrollLeft = tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2
  }, [current])

  const link = (path: string) => (e: MouseEvent) => {
    e.preventDefault()
    goTo(path)
  }
  return (
    <header className="bar fixed">
      <Brand />
      <nav aria-label="Pages" className="tabs" ref={nav}>
        {/* Before that, a shared link shows its page but not the others. */}
        {PAGES.filter((p) => unlocked || p.id === current).map((p) => (
          <a key={p.id} href={p.path + withDetail(search, null)} aria-current={p.id === current ? 'page' : undefined} onClick={link(p.path)}>
            {p.id === current && <span className="tab-pill" />}
            <span className="tab-label">{p.tab}</span>
          </a>
        ))}
      </nav>
      <a className="btn small" href="/journey" onClick={link('/journey')}>
        Journey
      </a>
      <ShareButton />
    </header>
  )
}
