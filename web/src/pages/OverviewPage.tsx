import { useCallback, useState, type MouseEvent, type ReactNode } from 'react'
import { MiniArcs } from '../components/AttentionArcs'
import { formatPct, rowOf, wordLabel } from '../components/display'
import { GuessBars } from '../components/GuessBars'
import { topGuesses } from '../components/guesses'
import { NeuronDots } from '../components/NeuronDots'
import { PartSwitch } from '../components/PartSwitch'
import { Stepper } from '../components/Stepper'
import { TokenChip } from '../components/TokenChip'
import { AddingDetail, SteadyDetail } from '../details/overview'
import { useViewStore } from '../store/viewStore'
import { useZoomTo } from '../zoom/useZoomTo'
import { useExperiment } from './experiment'
import { Page, Panel } from './Page'
import { partName, PARTS, type ModelPart } from './puzzle'
import { blockPath, pageOf } from './routes'

interface CardProps {
  title: string
  to: string
  lit: boolean
  off?: boolean
  control?: ReactNode
  children: ReactNode
}

/** One stop on the map. Its title opens the page about it. */
function MapCard({ title, to, lit, off, control, children }: CardProps) {
  const zoomTo = useZoomTo()
  return (
    <div className={`map-card${lit ? ' lit' : ''}${off ? ' off' : ''}`} data-zoom-to={to}>
      <div className="map-card-head">
        <a
          href={to}
          onClick={(e: MouseEvent<HTMLAnchorElement>) => {
            e.preventDefault()
            zoomTo(to, e.currentTarget.closest('.map-card'))
          }}
        >
          {title}
        </a>
        {control}
      </div>
      {children}
    </div>
  )
}

const Arrow = () => <span className="map-arrow" aria-hidden />

/** The whole model as a map: words in, two rounds of attention and neurons, a guess out. */
export function OverviewPage() {
  const { trace, selected } = useExperiment()
  const { knockouts, toggleKnockout, setText } = useViewStore()
  const [step, setStep] = useState(PARTS.length + 1)
  const onStep = useCallback((s: number) => setStep(s), [])
  const [top] = topGuesses(trace, 1)
  const last = PARTS.length + 1

  const captions = [
    'Your words go in, after a “start” marker that shows where the text begins. The model turns each one into numbers.',
    ...PARTS.map((p) => (knockouts.includes(p.unit) ? `${partName(p)} is switched off, so this step adds nothing.` : `${partName(p)}. ${p.does}`)),
    `Out comes a guess for the next word: “${wordLabel(top.word)}”, ${formatPct(top.p)} sure.`,
  ]

  const card = (p: ModelPart, i: number) => {
    const neurons = trace.get(`block.${p.block}.mlp.gelu`)
    return (
      <MapCard key={p.unit} title={p.title} to={blockPath(p.page, p.block)} lit={step === i + 1} off={knockouts.includes(p.unit)} control={<PartSwitch unit={p.unit} />}>
        {p.page === 'attention' ? (
          <svg className="map-arcs" viewBox="0 0 150 66" aria-hidden>
            <MiniArcs trace={trace} scope={p.unit} selected={selected} x={0} y={0} w={150} h={66} />
          </svg>
        ) : (
          <NeuronDots values={rowOf(neurons.data, neurons.shape[1], selected)} />
        )}
      </MapCard>
    )
  }

  return (
    <Page
      id="overview"
      title="The whole model on one page"
      lead="Your words go in on one side and a guess for the next word comes out on the other. In between are two blocks built the same way, each with two parts: attention and neurons."
      tryThis={[
        { label: 'Switch block 1 attention on or off', run: () => toggleKnockout('block.0.attn') },
        { label: 'Use “the cat ate the”', run: () => setText('the cat ate the') },
        { label: 'Use “the girl sat on the”', run: () => setText('the girl sat on the') },
      ]}
      details={[
        {
          id: 'adding',
          label: 'How a part changes a word',
          title: 'Each part adds, it doesn’t replace',
          lead: 'A word’s numbers travel through the whole model. Each part works out a change, and the change is added to what was there. This is called a skip connection.',
          body: <AddingDetail />,
        },
        {
          id: 'steady',
          label: 'Keeping numbers steady',
          title: 'Keeping the numbers a steady size',
          lead: 'All that adding makes some words’ numbers grow while others stay small. Before each part, a step called LayerNorm brings them to a similar size.',
          body: <SteadyDetail />,
        },
      ]}
      question="knockout-part"
      terms={[
        { term: 'Language model', meaning: 'A program that guesses the next word. Repeating the guess is how it writes.' },
        { term: 'Transformer block', meaning: 'Attention plus neurons. This model has 2 blocks. Large ones have dozens or more.' },
        { term: 'What this map leaves out', meaning: 'Two helpers inside each block, skip connections and LayerNorm. Zoom in to see them.' },
      ]}
    >
      <Panel title="From words to a guess" hint="Click a title to look inside, or flip a switch to take a part out and watch the guess change.">
        <div className="map">
          <MapCard title="Your words" to={pageOf('words').path} lit={step === 0}>
            <div className="map-words">
              {trace.tokens.map((t, i) => (
                <TokenChip key={i} token={t} position={i} />
              ))}
            </div>
          </MapCard>
          <Arrow />
          {[0, 1].map((b) => (
            <div key={b} className="map-block-wrap">
              <div className="map-block">
                <span className="map-block-name">Block {b + 1}</span>
                {card(PARTS[2 * b], 2 * b)}
                <Arrow />
                {card(PARTS[2 * b + 1], 2 * b + 1)}
              </div>
              <Arrow />
            </div>
          ))}
          <MapCard title="Next-word guess" to={pageOf('prediction').path} lit={step === last}>
            <GuessBars guesses={topGuesses(trace, 4)} />
          </MapCard>
        </div>
        <p className="takeaway inline" role="status">
          {captions[step]}
        </p>
        <Stepper count={captions.length} step={step} onStep={onStep} />
      </Panel>
    </Page>
  )
}
