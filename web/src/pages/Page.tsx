import type { ReactNode } from 'react'
import { SentenceBuilder } from '../app/SentenceBuilder'
import { KnockoutStatus } from '../app/KnockoutStatus'
import { DetailDialog, type Detail } from '../details/DetailDialog'
import { useDetail } from '../details/useDetail'
import { ZoomButton } from '../details/ZoomButton'
import { Checkpoint } from '../questions/Checkpoint'
import { useProgress } from '../store/progress'
import { useZoomTo } from '../zoom/useZoomTo'
import { PAGES, type PageId } from './routes'

export interface TryThis {
  label: string
  run(): void
}

interface PageProps {
  id: PageId
  title: string
  /** One or two plain sentences: the page's single idea. */
  lead: ReactNode
  /** One-click experiments. */
  tryThis?: readonly TryThis[]
  /** The mechanics behind the page, hidden until someone zooms in. */
  details?: readonly Detail[]
  /** Checkpoint id. */
  question?: string
  /** Proper names for what the page showed, for anyone who wants them. */
  terms?: readonly { term: string; meaning: string }[]
  /** The interactive part. */
  children: ReactNode
}

/**
 * The one layout every page uses, always in this order: title and idea, your
 * sentence, something to play with, things to try, ways to zoom in, a quick
 * question, the proper names, and the way on.
 */
export function Page({ id, title, lead, tryThis = [], details = [], question, terms = [], children }: PageProps) {
  const zoomTo = useZoomTo()
  const unlocked = useProgress((s) => s.unlocked)
  const { id: detailId, close } = useDetail()
  const detail = details.find((d) => d.id === detailId)
  const at = PAGES.findIndex((p) => p.id === id)
  const [prev, next] = [PAGES[at - 1], PAGES[at + 1]]
  return (
    <article className="page-body">
      <header className="page-head">
        <p className="page-step">
          Explore
        </p>
        <h1>{title}</h1>
        <p className="page-lead">{lead}</p>
      </header>

      <SentenceBuilder />
      <KnockoutStatus />

      {children}

      {tryThis.length > 0 && (
        <section className="try-this" aria-label="Try this">
          <h2>Try this</h2>
          {tryThis.map((t) => (
            <button key={t.label} type="button" className="btn" onClick={t.run}>
              {t.label}
            </button>
          ))}
        </section>
      )}

      {details.length > 0 && (
        <section className="try-this" aria-label="Zoom in">
          <h2>Zoom in</h2>
          {details.map((d) => (
            <ZoomButton key={d.id} to={d.id}>
              {d.label}
            </ZoomButton>
          ))}
        </section>
      )}

      {question && <Checkpoint id={question} />}

      {terms.length > 0 && (
        <details className="terms">
          <summary>The proper names</summary>
          <dl>
            {terms.map((t) => (
              <div key={t.term}>
                <dt>{t.term}</dt>
                <dd>{t.meaning}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      {unlocked ? (
        <nav className="pager" aria-label="Previous and next page">
          {prev ? (
            <button type="button" className="btn" onClick={() => zoomTo(prev.path)}>
              ← {prev.tab}
            </button>
          ) : (
            <span />
          )}
          {next && (
            <button type="button" className="btn primary" onClick={() => zoomTo(next.path)}>
              Next: {next.tab} →
            </button>
          )}
        </nav>
      ) : (
        <nav className="pager" aria-label="Journey">
          <p>This page is one stop on a guided journey through the model.</p>
          <button type="button" className="btn primary" onClick={() => zoomTo('/journey')}>
            Take the journey
          </button>
        </nav>
      )}

      {detail && <DetailDialog key={detail.id} detail={detail} onClose={close} />}
    </article>
  )
}

/** A white card holding one interactive thing. */
export function Panel({ title, hint, aside, children }: { title?: string; hint?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="panel">
      {(title || aside) && (
        <div className="panel-head">
          {title && <h2>{title}</h2>}
          {aside}
        </div>
      )}
      {hint && <p className="panel-hint">{hint}</p>}
      {children}
    </section>
  )
}
