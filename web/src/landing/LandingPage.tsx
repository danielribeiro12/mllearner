import { useEffect, useState, type ReactNode } from 'react'
import { Brand } from '../app/Brand'
import { useGoTo } from '../app/useGoTo'
import type { ModelWeights } from '../engine'
import { STEPS } from '../journey/steps'
import { useProgress } from '../store/progress'
import { LiveSentence } from './LiveSentence'
import './landing.css'

interface ChoiceProps {
  title: string
  sub: string
  primary?: boolean
  onClick(): void
}

function BigButton({ title, sub, primary, onClick }: ChoiceProps): ReactNode {
  return (
    <button type="button" className={primary ? 'big-button primary' : 'big-button'} onClick={onClick}>
      <span>
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 11h14M12 5l6 6-6 6" />
      </svg>
    </button>
  )
}

/** The introduction: what this is, a real model at work, and two ways in. */
export function LandingPage({ weights }: { weights: ModelWeights }) {
  // As it was on arrival, so the buttons don't change their words when one of them opens everything.
  const [{ reached, unlocked, unlock }] = useState(() => useProgress.getState())
  const goTo = useGoTo()
  const started = reached > 0 && !unlocked
  useEffect(() => {
    document.title = 'LLM Zoom | Learn how LLMs work'
  }, [])

  const learn = unlocked
    ? { title: 'Take the journey again', sub: `All ${STEPS.length} steps are open` }
    : started
      ? { title: 'Continue learning', sub: `Step ${reached + 1} of ${STEPS.length}: ${STEPS[reached].title}` }
      : { title: 'Start learning', sub: `A guided journey in ${STEPS.length} small steps` }

  return (
    <div className="landing glow">
      <header className="bar">
        <Brand />
      </header>
      <main>
        <div className="landing-head">
          <h1>Learn how LLMs work</h1>
          <p className="lead">
            Large language models, like the one behind ChatGPT, write one word at a time. Step inside a real one and see how. No
            background needed.
          </p>
        </div>
        <div className="landing-ways">
          <BigButton {...learn} primary={!unlocked} onClick={() => goTo('/journey')} />
          <BigButton
            title={unlocked ? 'Explore the model' : 'I know the basics'}
            sub={unlocked ? 'Every page is open to you' : 'Go straight to the whole model'}
            primary={unlocked}
            onClick={() => {
              unlock()
              goTo('/overview')
            }}
          />
        </div>
        <LiveSentence weights={weights} />
      </main>
    </div>
  )
}
