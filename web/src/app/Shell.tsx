import { useEffect, useMemo, useRef } from 'react'
import { useLocation } from 'react-router'
import { KIND_COLORS } from '../components/colors'
import { TokenChip } from '../components/TokenChip'
import { BaselineContext } from '../components/knockouts'
import { TraceContext } from '../components/traceContext'
import { forward, tokenize } from '../engine'
import { getLesson, LessonCard } from '../lessons'
import { getModule, ModuleHost } from '../modules'
import { breadcrumbs, paths, resolve } from '../modules/routes'
import { opTitle } from '../modules/op/opInfo'
import { useZoomTo } from '../modules/zoom/useZoomTo'
import { Camera } from '../modules/zoom/Camera'
import { useModelStore } from '../store/modelStore'
import { useSentenceText, useViewStore } from '../store/viewStore'
import { KnockoutStatus } from './KnockoutStatus'
import { SentenceInput } from './SentenceInput'
import './app.css'

/** Header (breadcrumbs, sentence, tokens) plus the current zoom level. */
export function Shell() {
  const { status, weights, sentences, error, load } = useModelStore()
  const { setText, selectedToken, setSelectedToken, knockouts, toggleKnockout, clearKnockouts } = useViewStore()
  const text = useSentenceText()
  const { pathname } = useLocation()
  const zoomTo = useZoomTo()
  const header = useRef<HTMLElement>(null)

  useEffect(() => {
    void load()
  }, [load])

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

  const nLayer = weights.config.n_layer
  const resolved = resolve(pathname, nLayer)
  // An op view needs a real, computed event at its scope.
  const opEvent = resolved?.route.module === 'op' ? trace.events.get(resolved.scope) : undefined
  const here = resolved?.route.module === 'op' && (!opEvent || opEvent.op === 'param') ? null : resolved
  const crumbs = breadcrumbs(pathname, nLayer)
  const lesson = here && here.route.module !== 'op' ? getLesson(getModule(here.route.module).lesson) : undefined
  const focus = selectedToken ?? trace.tokens.length - 1

  return (
    <TraceContext.Provider value={trace}>
      <BaselineContext.Provider value={knockouts.length ? baseline : null}>
        <div className="page">
          <header className="app-header" ref={header}>
            <div className="brand-row">
              <span className="brand">LLM Zoom</span>
              <nav aria-label="Zoom path" className="crumbs">
                {crumbs.map((c, i) =>
                  i === crumbs.length - 1 ? (
                    <span key={c.path} aria-current="page" className="crumb current" style={{ color: KIND_COLORS[c.route.kind].ink }}>
                      {c.title}
                    </span>
                  ) : (
                    <span key={c.path} className="crumb">
                      <a
                        href={c.path}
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
                  { to: paths.token, label: 'Follow a token' },
                  { to: paths.generate, label: 'Generate text' },
                ].map((m) => (
                  <a
                    key={m.to}
                    href={m.to}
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
            </div>
            <div className="input-row">
              <SentenceInput
                text={text}
                examples={sentences.map((s) => s.text)}
                vocab={weights.vocab}
                maxTokens={weights.config.block_size}
                tokenized={tokenized}
                onChange={setText}
              />
              <div className="token-row" role="group" aria-label="Tokens; click one to focus on it">
                {trace.tokens.map((t, i) => (
                  <TokenChip key={i} token={t} position={i} selected={i === focus} onClick={() => setSelectedToken(i)} />
                ))}
              </div>
            </div>
            {knockouts.length > 0 && (
              <KnockoutStatus trace={trace} baseline={baseline} knockouts={knockouts} onToggle={toggleKnockout} onClear={clearKnockouts} />
            )}
          </header>
  
          {here ? (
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
