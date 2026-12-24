import { useMemo, useState } from 'react'
import { rowOf, topK, wordLabel } from '../components/display'
import { NeuronDots } from '../components/NeuronDots'
import { NetworkDetail, NeuronMatrixDetail, OneNeuronDetail } from '../details/neurons'
import { ZoomButton } from '../details/ZoomButton'
import { neuronResponses } from '../engine'
import { useViewStore } from '../store/viewStore'
import { BlockPicker } from './BlockPicker'
import { useExperiment } from './experiment'
import { favouritesOf, themeOf } from './neuronThemes'
import { Page, Panel } from './Page'

/** One word's neurons, and what the picked one reacts to. */
export function NeuronsPage({ block }: { block: number }) {
  const { trace, weights, selected } = useExperiment()
  const { setText, setSelectedToken, knockouts } = useViewStore()
  const [picked, setPicked] = useState<number | null>(null)

  const scope = `block.${block}.mlp`
  const layer = trace.get(`${scope}.gelu`)
  const values = rowOf(layer.data, layer.shape[1], selected)
  // The first position only ever holds the start marker, so swapping it would be meaningless.
  const isStart = selected === 0
  const responses = useMemo(
    () => (isStart ? null : neuronResponses(weights, trace.ids, selected, block, knockouts)),
    [isStart, weights, trace, selected, block, knockouts],
  )
  // Until one is picked, show the hardest-firing neuron that has a simple theme, or else the hardest-firing one.
  const firing = topK(values, 5).filter((n) => values[n] > 0.25 * Math.max(...values))
  const neuron = picked ?? firing.find((n) => responses && themeOf(favouritesOf(responses, n, trace.vocab))) ?? topK(values, 1)[0]
  const favourites = responses ? favouritesOf(responses, neuron, trace.vocab) : []
  const max = Math.max(...favourites.map((f) => f.fires), 1e-6)
  const theme = themeOf(favourites)
  const word = wordLabel(trace.tokens[selected])

  const look = (text: string, position: number) => {
    setText(text)
    setSelectedToken(position)
    setPicked(null)
  }

  return (
    <Page
      id="neurons"
      title="Neurons: small pattern detectors"
      lead={`After looking back, each word is passed through ${values.length} neurons. A neuron is a tiny calculation that “fires”, meaning it gives a big number, when it spots a pattern it learned. Some react to actions, others to places or to describing words.`}
      tryThis={[
        { label: 'Look at “ate”', run: () => look('the mouse ate the', 3) },
        { label: 'Look at “mouse”', run: () => look('the mouse ate the', 2) },
        { label: 'Pick a neuron at random', run: () => setPicked(Math.floor(Math.random() * values.length)) },
      ]}
      details={[
        {
          id: 'network',
          label: 'The network diagram',
          title: 'How the neurons are connected',
          lead: `The word’s ${weights.config.d_model} numbers go in on the left. Every number is connected to all ${values.length} neurons, and every neuron to all ${weights.config.d_model} numbers coming out. Click a neuron to see its connections.`,
          body: <NetworkDetail scope={scope} neuron={neuron} onPick={setPicked} />,
        },
        {
          id: 'neuron',
          label: 'Inside one neuron',
          title: `Inside neuron ${neuron + 1}`,
          lead: 'A neuron does two small things: it adds up the numbers coming in, giving some more weight than others, and then it fires or stays quiet.',
          body: <OneNeuronDetail scope={scope} neuron={neuron} onPick={setPicked} />,
        },
        {
          id: 'neuron-matrix',
          label: 'As a matrix multiplication',
          title: 'All words and all neurons at once',
          lead: 'Computers don’t go neuron by neuron. They do every word and every neuron in one matrix multiplication.',
          body: <NeuronMatrixDetail scope={scope} neuron={neuron} />,
        },
      ]}
      question="same-neuron"
      terms={[
        { term: 'Feed-forward network', meaning: 'The full name for this layer of neurons (also called an MLP).' },
        { term: 'Activation', meaning: 'How hard a neuron fires.' },
        { term: 'GELU', meaning: 'The rule that keeps strong signals and mutes weak or negative ones.' },
      ]}
    >
      <Panel
        title={`${values.length} neurons looking at “${word}”`}
        hint="Darker means it fires harder. Click any neuron to see what it reacts to, or pick another word in your sentence."
        aside={<BlockPicker page="neurons" block={block} count={weights.config.n_layer} />}
      >
        <div className="split even">
          <NeuronDots values={values} picked={neuron} onPick={setPicked} />
          <div>
            <h3>Neuron {neuron + 1} fires hardest for</h3>
            {isStart ? (
              <p className="panel-hint">This is the marker for the start of the text. Pick a real word to see what its neurons react to.</p>
            ) : (
              <>
                <ol className="guess-bars">
                  {favourites.map((f, i) => (
                    <li key={i}>
                      <span className="gb-word">{f.word}</span>
                      <span className="gb-track">
                        <span className="gb-fill accent" style={{ width: `${(Math.max(0, f.fires) / max) * 100}%` }} />
                      </span>
                      <span className="gb-pct">{Math.max(0, f.fires).toFixed(1)}</span>
                    </li>
                  ))}
                </ol>
                <p className="panel-note">
                  {theme ? `Mostly ${theme.toLowerCase()}. ` : 'No simple theme here: many neurons react to a mix. '}
                  Found by putting every word the model knows in place of “{word}”.
                </p>
              </>
            )}
            <p className="look-inside">
              <ZoomButton to="neuron">Look inside neuron {neuron + 1}</ZoomButton>
            </p>
          </div>
        </div>
      </Panel>
    </Page>
  )
}
