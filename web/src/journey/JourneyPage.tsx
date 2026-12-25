import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Brand } from '../app/Brand'
import { DetailDialog } from '../details/DetailDialog'
import type { ModelWeights } from '../engine'
import { prefersLessMotion } from '../components/usePrefersReducedMotion'
import { useProgress } from '../store/progress'
import { morph } from '../app/morph'
import { makeRun } from './run'
import { StepList } from './StepList'
import { CHAPTERS, stepPath, STEPS } from './steps'
import { Trail } from './Trail'
import './journey.css'

interface JourneyPageProps {
  weights: ModelWeights
  /** The step asked for, or −1 to carry on where the visitor left off. */
  index: number
}

/**
 * The guided way through the model: one step on screen at a time. The next step
 * opens when this one has been left, and finishing the last one opens the
 * rest of the site.
 */
export function JourneyPage({ weights, index }: JourneyPageProps) {
  const { reached, unlocked, reach, unlock, startOver } = useProgress()
  const navigate = useNavigate()
  const run = useMemo(() => makeRun(weights), [weights])
  const [finished, setFinished] = useState<{ step: number; note?: ReactNode } | null>(null)
  const [listOpen, setListOpen] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const last = STEPS.length - 1
  const open = unlocked ? last : reached

  const go = useCallback(
    (to: number) => {
      if (to < 0 || to > last) return
      // Which way the scenes move: deeper in, or back out.
      document.documentElement.dataset.travel = to >= index ? 'in' : 'out'
      morph(() => {
        setListOpen(false)
        reach(to)
        void navigate(stepPath(to))
        window.scrollTo({ top: 0, behavior: 'instant' })
      })
    },
    [index, last, navigate, reach],
  )

  const done = finished?.step === index
  const ready = done || index < open
  const isLast = index === last

  // A layout effect, so the keys already work at the moment the step shows as done.
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (listOpen || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowRight' && ready && !isLast) go(index + 1)
      if (e.key === 'ArrowLeft') go(index - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, index, ready, isLast, listOpen])

  // Screen readers and keyboards start at the new step's title, but not on the first page load.
  const shown = useRef(index)
  useEffect(() => {
    if (shown.current !== index) heading.current?.focus({ preventScroll: true })
    shown.current = index
  }, [index])
  useEffect(() => {
    document.title = `${STEPS[Math.max(0, index)].title} | LLM Zoom`
  }, [index])

  // On a small screen what just appeared can be hidden behind the footer: bring it into view.
  useEffect(() => {
    if (!done) return
    let height = 0
    const reveal = () => {
      const now = document.documentElement.scrollHeight
      if (now > height) window.scrollTo({ top: now, behavior: prefersLessMotion() ? 'instant' : 'smooth' })
      height = now
    }
    reveal()
    // Some results are still growing into place: look once more when they have settled.
    const timer = window.setTimeout(reveal, 1000)
    return () => window.clearTimeout(timer)
  }, [done])

  // No step named: carry on. A step that is still locked: go to the furthest open one.
  if (index < 0) return <Navigate to={stepPath(unlocked ? 0 : reached)} replace />
  if (index > open) return <Navigate to={stepPath(open)} replace />

  const step = STEPS[index]
  const chapter = CHAPTERS[step.chapter]
  const { Scene } = step

  return (
    <div className="journey glow" style={{ '--hue': chapter.hue } as CSSProperties}>
      <header className="bar">
        <Brand />
        <Trail at={index} open={open} onGo={go} />
        <button type="button" className="btn small" onClick={() => setListOpen(true)}>
          All steps
        </button>
      </header>

      <main className="j-main">
        <div className="head" key={`head-${step.id}`}>
          <p className="kicker">{chapter.name}</p>
          <h1 ref={heading} tabIndex={-1}>
            {step.title}
          </h1>
          <p className="lead">{step.text}</p>
        </div>
        <section className="stage" key={step.id} aria-label={step.title}>
          <Scene run={run} onDone={(note) => setFinished({ step: index, note })} />
        </section>
      </main>

      <footer className={done ? 'foot done' : 'foot'}>
        <button type="button" className="btn" onClick={() => go(index - 1)} disabled={index === 0}>
          Back
        </button>
        <p className="say" role="status" key={`${step.id}-${done}`}>
          {done ? (finished.note ?? step.takeaway(run)) : step.task}
        </p>
        {isLast ? (
          <button type="button" className="btn" onClick={() => go(0)}>
            Walk it again
          </button>
        ) : (
          <button type="button" className={ready ? 'btn primary foot-next' : 'btn foot-next'} onClick={() => go(index + 1)}>
            {ready ? 'Next' : 'Skip'}
          </button>
        )}
      </footer>

      {listOpen && (
        <DetailDialog
          detail={{
            id: 'steps',
            label: '',
            title: 'Your journey',
            lead: unlocked ? 'Every step is open. Jump to any of them.' : `You are on step ${index + 1} of ${STEPS.length}. The next steps open as you go.`,
            body: (
              <StepList
                at={index}
                open={open}
                unlocked={unlocked}
                onGo={go}
                onUnlock={() => {
                  unlock()
                  void navigate('/overview')
                }}
                onStartOver={() => {
                  startOver()
                  setFinished(null)
                  go(0)
                }}
              />
            ),
          }}
          closeLabel="Close"
          onClose={() => setListOpen(false)}
        />
      )}
    </div>
  )
}
