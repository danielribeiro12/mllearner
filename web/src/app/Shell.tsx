import { useEffect, useMemo } from 'react'
import { Navigate, useLocation } from 'react-router'
import { forward, tokenize, type ModelWeights } from '../engine'
import { JourneyPage } from '../journey/JourneyPage'
import { stepOf } from '../journey/steps'
import { AttentionPage } from '../pages/AttentionPage'
import { ExperimentContext, type Experiment } from '../pages/experiment'
import { NeuronsPage } from '../pages/NeuronsPage'
import { OverviewPage } from '../pages/OverviewPage'
import { PredictionPage } from '../pages/PredictionPage'
import { movedTo, resolve, type Resolved } from '../pages/routes'
import { WordsPage } from '../pages/WordsPage'
import { WritePage } from '../pages/WritePage'
import { useModelStore } from '../store/modelStore'
import { openSharedExperiment, useShareUrl } from '../store/useShareUrl'
import { useProgress } from '../store/progress'
import { useSentenceText, useViewStore } from '../store/viewStore'
import { Brand } from './Brand'
import { useGoTo } from './useGoTo'

function CurrentPage({ at: { page, block } }: { at: Resolved }) {
  switch (page.id) {
    case 'overview':
      return <OverviewPage />
    case 'words':
      return <WordsPage />
    case 'attention':
      return <AttentionPage block={block} />
    case 'neurons':
      return <NeuronsPage block={block} />
    case 'prediction':
      return <PredictionPage />
    case 'write':
      return <WritePage />
  }
}

/** Loads the model, then shows the introduction, the journey or one of the open pages. */
export function Shell() {
  const { status, weights, error, load } = useModelStore()
  const unlocked = useProgress((s) => s.unlocked)
  const { pathname, search } = useLocation()

  useEffect(() => {
    void load(openSharedExperiment)
  }, [load])

  if (status === 'error') return <p className="loading glow">Could not load the model: {error}</p>
  if (!weights) return <p className="loading glow">Loading the model…</p>

  if (pathname === '/') {
    // The bare site is the journey until it's finished. Older shared links ("/?text=…") meant the overview.
    return <Navigate to={{ pathname: search || unlocked ? '/overview' : '/journey', search }} replace />
  }
  const step = stepOf(pathname)
  if (step !== null) return <JourneyPage weights={weights} index={step} />
  const at = resolve(pathname, weights.config.n_layer)
  const moved = at ? null : movedTo(pathname)
  if (moved) return <Navigate to={{ pathname: moved, search }} replace />
  return <Explore weights={weights} at={at} />
}

/** The open part of the site: every page runs the model on the learner's own sentence. */
function Explore({ weights, at }: { weights: ModelWeights; at: Resolved | null }) {
  const sentences = useModelStore((s) => s.sentences)
  const knockouts = useViewStore((s) => s.knockouts)
  const text = useSentenceText()
  useShareUrl(true)

  const experiment = useMemo<Experiment>(() => {
    const tokenized = tokenize(text, weights.vocab, weights.config.block_size)
    const baseline = forward(weights, tokenized.ids)
    const trace = knockouts.length ? forward(weights, tokenized.ids, { knockouts }) : baseline
    return { weights, tokenized, baseline, trace, text, examples: sentences.map((s) => s.text) }
  }, [weights, sentences, text, knockouts])

  const tab = at?.page.tab
  useEffect(() => {
    document.title = tab ? `${tab} | LLM Zoom` : 'LLM Zoom'
  }, [tab])

  return (
    <ExperimentContext.Provider value={experiment}>
      {at ? <CurrentPage at={at} /> : <NotFound />}
    </ExperimentContext.Provider>
  )
}

function NotFound() {
  const goTo = useGoTo()
  return (
    <div className="site glow">
      <header className="bar">
        <Brand />
      </header>
      <main className="page lost">
        <div className="head">
          <h1>There’s no page here</h1>
          <p className="lead">The link may be old or mistyped.</p>
        </div>
        <button type="button" className="btn primary" onClick={() => goTo('/')}>
          Go to the start
        </button>
      </main>
    </div>
  )
}
