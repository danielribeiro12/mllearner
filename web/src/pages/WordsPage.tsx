import { useState } from 'react'
import { maxAbsFinite } from '../components/colors'
import { rowOf, wordLabel } from '../components/display'
import { NumberStrip } from '../components/NumberStrip'
import { OrderDetail, TableDetail } from '../details/words'
import { nearestWords } from '../engine'
import { useExperiment } from './experiment'
import { Page, Panel } from './Page'

/** Words as learned numbers, and which words have similar ones. */
export function WordsPage() {
  const { weights, trace, selected } = useExperiment()
  // A word explored from the list. It gives way when another word of the sentence is picked.
  const focus = `${trace.ids.join(',')}:${selected}`
  const [explored, setExplored] = useState<{ id: number; focus: string } | null>(null)
  const id = explored?.focus === focus ? explored.id : trace.ids[selected]
  const explore = (i: number) => setExplored({ id: i, focus })

  const table = weights.params.get('embed.tok.weight')!
  const width = table.shape[1]
  const maxAbs = maxAbsFinite(table.data)
  const word = wordLabel(trace.vocab[id])
  const near = nearestWords(weights, id, 5)

  return (
    <Page
      id="words"
      title="Words become numbers"
      lead={`A computer can’t read, so the model swaps every word for a list of ${width} numbers. It learned these lists from its training text, and words used in similar ways tend to end up with similar lists.`}
      tryThis={['bed', 'sat', 'cheese', 'sleepy'].map((w) => ({ label: `Look up “${w}”`, run: () => explore(trace.vocab.indexOf(w)) }))}
      details={[
        {
          id: 'order',
          label: 'Word order',
          title: 'How the model knows word order',
          lead: '“The dog chased the cat” and “the cat chased the dog” use the same words. To tell them apart, the model adds a second list of numbers that says where in the sentence each word is. This is called a positional embedding.',
          body: <OrderDetail />,
        },
        {
          id: 'table',
          label: 'The whole word table',
          title: 'Every word the model knows',
          lead: 'Turning a word into numbers is a lookup: find its row and read it off. There is no calculation.',
          body: <TableDetail picked={id} onPick={explore} />,
        },
      ]}
      question="nearest-word"
      terms={[
        { term: 'Token', meaning: 'A piece of text the model reads as one unit. Here every word is one token.' },
        { term: 'Embedding', meaning: 'The list of numbers that stands for a word.' },
        { term: 'Positional embedding', meaning: 'A second list, added to the first, that says where in the sentence the word is. Zoom in on “Word order” to see it.' },
      ]}
    >
      <Panel title={`“${word}” as ${width} numbers`} hint="Each square is one number: red above zero, blue below, stronger color for bigger. Point at one to read it.">
        <div className="word-row main">
          <span className="word-name">{word}</span>
          <NumberStrip values={rowOf(table.data, width, id)} maxAbs={maxAbs} label={`The ${width} numbers for ${word}`} />
        </div>
        <h3>The words most like it</h3>
        <p className="panel-hint">Compare the colors with the row above. Click a word to look it up.</p>
        <ul className="word-rows">
          {near.map((n) => (
            <li key={n.id}>
              <button type="button" className="word-row" onClick={() => explore(n.id)}>
                <span className="word-name">{trace.vocab[n.id]}</span>
                <NumberStrip values={rowOf(table.data, width, n.id)} maxAbs={maxAbs} label={`The numbers for ${trace.vocab[n.id]}`} />
                <span className="likeness">
                  <span className="gb-track">
                    <span className="gb-fill accent" style={{ width: `${Math.max(0, n.score) * 100}%` }} />
                  </span>
                  {n.score.toFixed(2)}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="panel-note">A score of 1 means the same pattern, 0 means nothing in common, and below 0 means opposite patterns. A model this small gets some matches wrong.</p>
      </Panel>
    </Page>
  )
}
