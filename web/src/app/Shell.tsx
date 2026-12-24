import { useEffect, useMemo, useRef } from 'react'
import { Navigate, useLocation } from 'react-router'
import { forward, tokenize } from '../engine'
import { AttentionPage } from '../pages/AttentionPage'
import { ChallengePage } from '../pages/ChallengePage'
import { ExperimentContext, type Experiment } from '../pages/experiment'
import { NeuronsPage } from '../pages/NeuronsPage'
import { OverviewPage } from '../pages/OverviewPage'
import { PredictionPage } from '../pages/PredictionPage'
import { movedTo, pageOf, resolve, type Resolved } from '../pages/routes'
import { WordsPage } from '../pages/WordsPage'
import { WritePage } from '../pages/WritePage'
import { useModelStore } from '../store/modelStore'
import { useProgress } from '../store/progress'
import { openSharedExperiment, useShareUrl } from '../store/useShareUrl'
import { useSentenceText, useViewStore } from '../store/viewStore'
import { Camera } from '../zoom/Camera'
import { TopBar } from './TopBar'
import './app.css'

function CurrentPage({ at: { page, block } }: { at: Resolved }) {
  switch (page.id) {
    case 'challenge':
      return <ChallengePage />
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

/** Loads the model, runs it on the learner's sentence, and shows the page for the URL. */
export function Shell() {
  const { status, weights, sentences, error, load } = useModelStore()
  const knockouts = useViewStore((s) => s.knockouts)
  const text = useSentenceText()
  const { pathname, search, key } = useLocation()
  const { introDone, finishIntro } = useProgress()
  const header = useRef<HTMLElement>(null)

  useEffect(() => {
    void load(openSharedExperiment)
  }, [load])
  useShareUrl(status === 'ready')

  const experiment = useMemo<Experiment | null>(() => {
    if (!weights) return null
    const tokenized = tokenize(text, weights.vocab, weights.config.block_size)
    const baseline = forward(weights, tokenized.ids)
    const trace = knockouts.length ? forward(weights, tokenized.ids, { knockouts }) : baseline
    return { weights, tokenized, baseline, trace, text, examples: sentences.map((s) => s.text) }
  }, [weights, sentences, text, knockouts])

  const at = resolve(pathname, weights?.config.n_layer ?? 2)
  const moved = at ? null : movedTo(pathname)
  // A first visit to the bare site opens on the challenge. Links to a page or an experiment go straight there,
  // and so does choosing Overview later on (only a page load has the "default" key).
  const toIntro = at?.page.id === 'overview' && !search && !introDone && key === 'default'

  const pageId = at?.page.id
  const passedIntro = !introDone && !toIntro && pageId !== undefined && pageId !== 'challenge'
  useEffect(() => {
    if (passedIntro) finishIntro()
  }, [passedIntro, finishIntro])
  const tab = at?.page.tab
  useEffect(() => {
    document.title = tab ? `${tab} | LLM Zoom` : 'LLM Zoom'
  }, [tab])

  if (status === 'error') return <p className="page-body">Could not load the model: {error}</p>
  if (!experiment) return <p className="page-body">Loading the model…</p>
  if (moved) return <Navigate to={{ pathname: moved, search }} replace />
  if (toIntro) return <Navigate to={pageOf('challenge').path} replace />

  return (
    <ExperimentContext.Provider value={experiment}>
      <header className="app-header" ref={header}>
        <TopBar current={pageId ?? null} />
      </header>
      <main>
        {at ? (
          // Switching blocks stays on the same page, so the camera only flies between pages.
          <Camera viewKey={at.page.path} header={header}>
            <CurrentPage at={at} />
          </Camera>
        ) : (
          <p className="page-body">There’s no page here. Pick one from the menu above.</p>
        )}
      </main>
    </ExperimentContext.Provider>
  )
}
