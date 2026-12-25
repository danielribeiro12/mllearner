import type { CSSProperties, ReactNode } from 'react'
import { KnockoutStatus } from '../app/KnockoutStatus'
import { SentenceTools, SentenceWords } from '../app/Sentence'
import { TopBar } from '../app/TopBar'
import { useGoTo } from '../app/useGoTo'
import { formatPct, wordLabel } from '../components/display'
import { topGuesses } from '../components/guesses'
import { DetailDialog, type Detail } from '../details/DetailDialog'
import { useDetail } from '../details/useDetail'
import { ZoomButton } from '../details/ZoomButton'
import { Checkpoint } from '../questions/Checkpoint'
import { useProgress } from '../store/progress'
import { useExperiment } from './experiment'
import { PAGES, pageOf, type PageId } from './routes'
import './pages.css'

export interface TryThis {
  label: string
  run(): void
}

interface PageProps {
  id: PageId
  title: string
  /** One or two plain sentences: the page's single idea. */
  lead: ReactNode
  /** The sentence, for pages that draw on the words themselves. Plain words otherwise. */
  sentence?: ReactNode
  /** One-click experiments. */
  tryThis: readonly TryThis[]
  /** The mechanics behind the page, hidden until someone zooms in. */
  details: readonly Detail[]
  /** Checkpoint id. */
  question: string
  /** Proper names for what the page showed, for anyone who wants them. */
  terms: readonly { term: string; meaning: string }[]
  /** The interactive part. */
  children: ReactNode
}

/**
 * The one layout every open page uses, always in this order: title and idea,
 * your sentence, something to play with, then three cards (things to try, ways
 * to zoom in, a quick question) and the proper names. The frame is the
 * journey's: a bar on top, and a foot with the way back and on.
 */
export function Page({ id, title, lead, sentence, tryThis, details, question, terms, children }: PageProps) {
  const { id: detailId, close } = useDetail()
  const detail = details.find((d) => d.id === detailId)
  return (
    <div className="site glow" style={{ '--hue': pageOf(id).hue } as CSSProperties}>
      <TopBar current={id} />
      <main className="page">
        <div className="head">
          <p className="kicker">{pageOf(id).tab}</p>
          <h1>{title}</h1>
          <p className="lead">{lead}</p>
        </div>

        <section className="sentence" aria-label="Your sentence">
          {sentence ?? <SentenceWords />}
          <SentenceTools />
        </section>
        <KnockoutStatus />

        <section className="stage" aria-label={title}>
          {children}
        </section>

        <div className="extras">
          <section className="card" aria-label="Try this">
            <h2>Try this</h2>
            {tryThis.map((t) => (
              <button key={t.label} type="button" className="extra" onClick={t.run}>
                {t.label}
              </button>
            ))}
          </section>
          <section className="card" aria-label="Zoom in">
            <h2>Zoom in</h2>
            {details.map((d) => (
              <ZoomButton key={d.id} to={d.id} className="extra">
                {d.label}
              </ZoomButton>
            ))}
          </section>
          <Checkpoint id={question} />
        </div>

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
      </main>
      <PageFoot id={id} />
      {detail && <DetailDialog key={detail.id} detail={detail} onClose={close} />}
    </div>
  )
}

/** The way back and on, with the model's guess for the sentence always in view between them. */
function PageFoot({ id }: { id: PageId }) {
  const { trace } = useExperiment()
  const unlocked = useProgress((s) => s.unlocked)
  const goTo = useGoTo()
  const at = PAGES.findIndex((p) => p.id === id)
  const [prev, next] = [PAGES[at - 1], PAGES[at + 1]]
  const [guess] = topGuesses(trace, 1)

  if (!unlocked) {
    return (
      <footer className="foot">
        <span />
        <p className="say">This page is one stop on a guided journey.</p>
        <button type="button" className="btn primary" onClick={() => goTo('/journey')}>
          Take the journey
        </button>
      </footer>
    )
  }
  return (
    <footer className="foot">
      <button type="button" className="btn" onClick={() => prev && goTo(prev.path)} disabled={!prev}>
        {prev ? `← ${prev.tab}` : 'Back'}
      </button>
      <p className="say guess" key={`${guess.word}${formatPct(guess.p)}`}>
        <span>Its guess for the next word</span> <b>{wordLabel(guess.word)}</b> <span>{formatPct(guess.p)}</span>
      </p>
      {next ? (
        <button type="button" className="btn primary" onClick={() => goTo(next.path)}>
          {next.tab} →
        </button>
      ) : (
        <button type="button" className="btn" onClick={() => goTo(PAGES[0].path)}>
          Back to {PAGES[0].tab.toLowerCase()}
        </button>
      )}
    </footer>
  )
}

/** A card holding one interactive thing. */
export function Panel({ title, hint, aside, children }: { title: string; hint?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="card wide">
      <div className="card-head">
        <h2>{title}</h2>
        {aside}
      </div>
      {hint && <p className="hint">{hint}</p>}
      {children}
    </section>
  )
}
