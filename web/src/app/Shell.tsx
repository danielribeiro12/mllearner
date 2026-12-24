import { useEffect, useMemo, useRef } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Challenge } from '../challenge/Challenge'
import { KIND_COLORS } from '../components/colors'
import { BaselineContext } from '../components/knockouts'
import { TraceContext } from '../components/traceContext'
import { forward, tokenize } from '../engine'
import { getLesson, LessonCard } from '../lessons'
import { useProgress } from '../lessons/progress'
import { getModule, ModuleHost } from '../modules'
import { breadcrumbs, paths, resolve } from '../modules/routes'
import { opTitle } from '../modules/op/opInfo'
import { useZoomTo } from '../modules/zoom/useZoomTo'
import { Camera } from '../modules/zoom/Camera'
import { useModelStore } from '../store/modelStore'
import { openSharedExperiment, useShareUrl } from '../store/useShareUrl'
import { useSentenceText, useViewStore } from '../store/viewStore'
import { KnockoutStatus } from './KnockoutStatus'
import { SentenceBuilder } from './SentenceBuilder'
import { ShareButton } from './ShareButton'
import './app.css'

/** Header (breadcrumbs, sentence, tokens) plus the current zoom level. */
export function Shell() {
  const { status, weights, sentences, error, load } = useModelStore()
  const { setText, selectedToken, setSelectedToken, knockouts, toggleKnockout, clearKnockouts } = useViewStore()
  const text = useSentenceText()
  const { pathname, search, key } = useLocation()
  const introDone = useProgress((s) => s.introDone)
  const zoomTo = useZoomTo()
  const header = useRef<HTMLElement>(null)

  useEffect(() => {
    void load(openSharedExperiment)
  }, [load])

  useShareUrl(status === 'ready')

  const tokenized = useMemo(
    () => (weights ? tokenize(text, weights.vocab, weights.config.block_size) : null),
    [weights, text],
  )
  const baseline = useMemo(() => (weights && tokenized ? forward(weights, tokenized.ids) : null), [weights, tokenized])
  const trace = useMemo(
    () => (weights && tokenized && knockouts.length ? forward(weights, tokenized.ids, { knockouts }) : baseline),
    [weights, tokenized, knockouts, baseline],
  )

  if (status === 'error') return <p className="page">Could not load the model: {error}</p>
  if (!trace || !baseline || !weights || !tokenized) return <p className="page">Loading the model…</p>

  // A first visit to the bare site opens on the challenge. Links to a view or an experiment go straight there,
  // and so does zooming out to the model later on (only a page load has the "default" key).
  if (pathname === paths.model && !search && !introDone && key === 'default') return <Navigate to={paths.challenge} replace />

  const onChallenge = pathname === paths.challenge
  const nLayer = weights.config.n_layer
  const resolved = resolve(pathname, nLayer)
  // An op view needs a real, computed event at its scope.
  const opEvent = resolved?.route.module === 'op' ? trace.events.get(resolved.scope) : undefined
  const here = resolved?.route.module === 'op' && (!opEvent || opEvent.op === 'param') ? null : resolved
  const crumbs = breadcrumbs(pathname, nLayer)
  const lesson = here && here.route.module !== 'op' ? getLesson(getModule(here.route.module).lesson) : undefined

  return (
    <TraceContext.Provider value={trace}>
      <BaselineContext.Provider value={knockouts.length ? baseline : null}>
        <div className="page">
          <header className="app-header" ref={header}>
            <div className="brand-row">
              <span className={onChallenge ? 'brand alone' : 'brand'}>LLM Zoom</span>
              <nav aria-label="Zoom path" className="crumbs">
                {!onChallenge && crumbs.map((c, i) =>
                  i === crumbs.length - 1 ? (
                    <span key={c.path} aria-current="page" className="crumb current" style={{ color: KIND_COLORS[c.route.kind].ink }}>
                      {c.title}
                    </span>
                  ) : (
                    <span key={c.path} className="crumb">
                      <a
                        href={c.path + search}
                        onClick={(e) => {
                          e.preventDefault()
                          zoomTo(c.path)
                        }}
                      >
                        {c.title}
                      </a>
                      <span className="crumb-sep" aria-hidden>›</span>
                    </span>
                  ),
                )}
              </nav>
              <nav aria-label="Other views" className="modes">
                {[
                  { to: paths.challenge, label: 'Challenge' },
                  { to: paths.token, label: 'Follow a token' },
                  { to: paths.generate, label: 'Generate text' },
                ].map((m) => (
                  <a
                    key={m.to}
                    href={m.to + search}
                    aria-current={pathname === m.to ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault()
                      zoomTo(m.to)
                    }}
                  >
                    {m.label}
                  </a>
                ))}
              </nav>
              {!onChallenge && <ShareButton />}
            </div>
            {!onChallenge && <div className="input-row">
              <SentenceBuilder
                trace={trace}
                text={text}
                examples={sentences.map((s) => s.text)}
                maxTokens={weights.config.block_size}
                tokenized={tokenized}
                selectedToken={selectedToken}
                onSelect={setSelectedToken}
                onChange={setText}
              />
            </div>}
            {!onChallenge && knockouts.length > 0 && (
              <KnockoutStatus trace={trace} baseline={baseline} knockouts={knockouts} onToggle={toggleKnockout} onClear={clearKnockouts} />
            )}
          </header>
  
          {onChallenge ? (
            <Camera viewKey={pathname} header={header}>
              <Challenge weights={weights} />
            </Camera>
          ) : here ? (
            <Camera viewKey={pathname} header={header}>
              <h1 className="view-title">{opEvent ? `${opTitle(opEvent)}: ${here.title}` : here.title}</h1>
              {lesson && !getModule(here.route.module).lessonAfter && (
                <LessonCard id={lesson.id} title={lesson.title} scope={here.scope} Content={lesson.Content} />
              )}
              <ModuleHost module={getModule(here.route.module)} trace={trace} scope={here.scope} />
              {lesson && getModule(here.route.module).lessonAfter && (
                <LessonCard id={lesson.id} title={lesson.title} scope={here.scope} Content={lesson.Content} />
              )}
            </Camera>
          ) : (
            <p>
              Nothing at this zoom level.{' '}
              <a href="/" onClick={(e) => (e.preventDefault(), zoomTo('/'))}>
                Back to the model
              </a>
            </p>
          )}
        </div>
      </BaselineContext.Provider>
    </TraceContext.Provider>
  )
}
